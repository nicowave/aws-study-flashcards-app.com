#!/bin/zsh
# =============================================================================
# Level Up Study Hub - Universal Deployment Script (ZSH Compatible)
# =============================================================================
# Deploys the Study Hub Homepage, the certification study games, and Tutorials
# Run from: ~/dev/sites/aws-study-flashcards.com/
# Usage: ./deploy.sh [all|hub|cloud|ai|saa|dva|bash|python|js|typescript|spanish|react|maps|tech|analytics|work|ai-security|work-nonprofit|ai-security-nonprofit|work-finance|ai-security-finance|ai-security-healthcare|ai-security-government|work-corporate|work-tech|work-data|tutorials|newsletter]
# =============================================================================

set -e  # Exit on any error

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color
BOLD='\033[1m'

# Get the script's directory (root of project)
SCRIPT_DIR="${0:A:h}"

# =============================================================================
# Helper Functions
# =============================================================================

print_header() {
    echo ""
    echo "${CYAN}═══════════════════════════════════════════════════════════════${NC}"
    echo "${CYAN}  $1${NC}"
    echo "${CYAN}═══════════════════════════════════════════════════════════════${NC}"
    echo ""
}

print_step() {
    echo "${YELLOW}▶ $1${NC}"
}

print_success() {
    echo "${GREEN}✓ $1${NC}"
}

print_error() {
    echo "${RED}✗ $1${NC}"
}

print_info() {
    echo "${CYAN}ℹ $1${NC}"
}

# =============================================================================
# Deployment Function
# =============================================================================

# robots.txt, sitemap.xml and llms.txt: short cache (the sync gives everything a year),
# and llms.txt as UTF-8 so its dashes don't garble.
upload_crawler_files() {
    local dir="$1" bucket="$2" f
    for f in robots.txt sitemap.xml llms.txt; do
        [ -f "${dir}/${f}" ] || continue
        local ctype="text/plain; charset=utf-8"
        [ "$f" = sitemap.xml ] && ctype="application/xml"
        aws s3 cp "${dir}/${f}" "s3://${bucket}/${f}" --cache-control "max-age=3600,public" --content-type "$ctype" > /dev/null
    done
}

# Install when node_modules is missing or older than package.json. Why: a git pull can add a
# dependency (e.g. the test libraries); checking only that node_modules exists would skip it,
# and vitest then stops to ask about the missing package mid-deploy.
# npm rewrites node_modules/.package-lock.json on every install, so it marks the last install.
ensure_deps() {
    if [ ! -d node_modules ] || [ package.json -nt node_modules/.package-lock.json ]; then
        print_step "Installing dependencies (package.json changed since the last install)..."
        npm install
    fi
}

# invalidate_cloudfront <paths> <id>...: each site has an old-name and a new-name distribution on one bucket; clear every one, even after a failure
invalidate_cloudfront() {
    local paths="$1" dist_id failed=0
    shift
    for dist_id in "$@"; do
        [ -n "$dist_id" ] || continue
        aws cloudfront create-invalidation --distribution-id "$dist_id" --paths "$paths" > /dev/null \
            || { print_error "CloudFront invalidation failed for ${dist_id}. The files are uploaded; run it again: aws cloudfront create-invalidation --distribution-id ${dist_id} --paths '${paths}'"; failed=$((failed + 1)); }
    done
    [ $failed -eq 0 ] || return 1
}

deploy_hub() {
    local site_name="Study Hub Homepage"
    local folder="aws-study-homepage"
    local bucket="aws-study-flashcards-app-home"
    local dist_id="E3D126UT3L72OL"
    local new_dist_id="EQQAL9UJ4QD8M"  # the same site on levelupstudyhub.com
    local site_path="${SCRIPT_DIR}/${folder}"
    
    print_header "Deploying: ${site_name}"
    
    if [ ! -d "$site_path" ]; then
        print_error "Directory not found: $site_path"
        return 1
    fi
    
    cd "$site_path"
    print_info "Working in: $site_path"

    # Guard: an untracked .env is required — building without it ships with
    # billing switched off and no price labels
    if [ ! -f .env ]; then
        print_error ".env missing in $folder — aborting. Copy it from the main checkout before deploying."
        cd "$SCRIPT_DIR"
        return 1
    fi
    
    # Install dependencies if needed
    print_step "Checking dependencies..."
    if [ ! -d "node_modules" ]; then
        print_step "Installing dependencies..."
        npm install
    fi
    print_success "Dependencies ready"

    # Component tests and the readiness data check (it compares the "Am I ready?" questions with
    # the games' current wording; if it fails, run: node scripts/build-readiness.mjs)
    ensure_deps  # a pull may have added test libraries since the last install
    print_step "Running the hub's tests..."
    npm test || { print_error "Tests failed: not deploying"; cd "$SCRIPT_DIR"; return 1; }
    print_success "Tests passed"
    
    # Build
    print_step "Building ${site_name}..."
    npm run build || { print_error "Build failed: not deploying"; cd "$SCRIPT_DIR"; return 1; }
    print_success "Build complete"
    
    # Sync to S3
    print_step "Uploading to S3: s3://${bucket}/"
    aws s3 sync dist/ "s3://${bucket}/" \
        --delete \
        --exclude "index.html" \
        --exclude "*/index.html" \
        --exclude "next/*" \
        --cache-control "max-age=31536000,public"

    aws s3 cp dist/index.html "s3://${bucket}/index.html" \
        --cache-control "no-cache,no-store,must-revalidate"
    # Folder pages (gis/index.html, served at /gis/) name hashed assets too, so they get
    # no-cache like the home page; the sync above skipped them so they never get a year
    local folder_page
    for folder_page in dist/*/index.html(N); do
        [[ "$folder_page" == dist/next/* ]] && continue
        aws s3 cp "$folder_page" "s3://${bucket}/${folder_page#dist/}" --cache-control "no-cache,no-store,must-revalidate" --content-type "text/html; charset=utf-8" > /dev/null
    done
    upload_crawler_files dist "$bucket"
    # privacy.html and terms.html: short cache too, so a change to the legal text reaches
    # browsers within an hour (the sync above gives them a year, like the hashed assets)
    local page
    for page in dist/*.html(N); do
        [ "$page" = dist/index.html ] && continue
        aws s3 cp "$page" "s3://${bucket}/${page#dist/}" --cache-control "max-age=3600,public" --content-type "text/html; charset=utf-8" > /dev/null
    done
    print_success "Files uploaded to S3"
    
    # Invalidate CloudFront
    print_step "Invalidating CloudFront cache..."
    invalidate_cloudfront "/*" "$dist_id" "$new_dist_id" || { cd "$SCRIPT_DIR"; return 1; }
    print_success "CloudFront invalidations created (old and new name)"
    
    cd "$SCRIPT_DIR"
    print_success "${site_name} deployed!"
    echo "  🌐 https://levelupstudyhub.com"
}

deploy_cloud() {
    local site_name="Cloud Practitioner Game"
    local folder="aws-cloud-practitioner-game"
    local bucket="cloud.aws-study-flashcards-app.com"
    local dist_id="E6NUXKK8FTCR1"
    local new_dist_id="EDFO69NOBW3ND"  # the same site on levelupstudyhub.com
    local site_path="${SCRIPT_DIR}/${folder}"
    
    print_header "Deploying: ${site_name}"
    
    if [ ! -d "$site_path" ]; then
        print_error "Directory not found: $site_path"
        return 1
    fi
    
    cd "$site_path"
    print_info "Working in: $site_path"

    # Guard: an untracked .env is required — building without it ships with
    # billing switched off and no price labels
    if [ ! -f .env ]; then
        print_error ".env missing in $folder — aborting. Copy it from the main checkout before deploying."
        cd "$SCRIPT_DIR"
        return 1
    fi
    
    # Install dependencies if needed
    print_step "Checking dependencies..."
    if [ ! -d "node_modules" ]; then
        print_step "Installing dependencies..."
        npm install
    fi
    print_success "Dependencies ready"

    # Every question and flashcard must cite an official AWS page checked within a year.
    ensure_deps  # a pull may have added test libraries since the last install
    print_step "Checking every question and card cites an official AWS source..."
    npm test || { print_error "Tests failed: not deploying"; cd "$SCRIPT_DIR"; return 1; }
    print_success "Sources check passed"
    
    # Build
    print_step "Building ${site_name}..."
    npm run build || { print_error "Build failed: not deploying"; cd "$SCRIPT_DIR"; return 1; }
    print_success "Build complete"
    
    # Sync to S3
    print_step "Uploading to S3: s3://${bucket}/"
    aws s3 sync dist/ "s3://${bucket}/" \
        --delete \
        --exclude "index.html" \
        --exclude "next/*" \
        --cache-control "max-age=31536000,public"
    
    aws s3 cp dist/index.html "s3://${bucket}/index.html" \
        --cache-control "no-cache,no-store,must-revalidate"
    upload_crawler_files dist "$bucket"
    print_success "Files uploaded to S3"
    
    # Invalidate CloudFront
    print_step "Invalidating CloudFront cache..."
    invalidate_cloudfront "/*" "$dist_id" "$new_dist_id" || { cd "$SCRIPT_DIR"; return 1; }
    print_success "CloudFront invalidations created (old and new name)"
    
    cd "$SCRIPT_DIR"
    print_success "${site_name} deployed!"
    echo "  ☁️  https://cloud.levelupstudyhub.com"
}

deploy_ai() {
    local site_name="AI Study Game"
    local folder="aws-ai-study-game"
    local bucket="ai.aws-study-flashcards-app.com"
    local dist_id="E23TPCWLVKFC65"
    local new_dist_id="E10Z4YFFKV0730"  # the same site on levelupstudyhub.com
    local site_path="${SCRIPT_DIR}/${folder}"
    
    print_header "Deploying: ${site_name}"
    
    if [ ! -d "$site_path" ]; then
        print_error "Directory not found: $site_path"
        return 1
    fi
    
    cd "$site_path"
    print_info "Working in: $site_path"

    # Guard: an untracked .env is required — building without it ships with
    # billing switched off and no price labels
    if [ ! -f .env ]; then
        print_error ".env missing in $folder — aborting. Copy it from the main checkout before deploying."
        cd "$SCRIPT_DIR"
        return 1
    fi
    
    # Install dependencies if needed
    print_step "Checking dependencies..."
    if [ ! -d "node_modules" ]; then
        print_step "Installing dependencies..."
        npm install
    fi
    print_success "Dependencies ready"

    # Every question, card and guide section must cite an official AWS page checked within a year.
    ensure_deps  # a pull may have added test libraries since the last install
    print_step "Checking every question, card and guide section cites an official AWS source..."
    npm test || { print_error "Tests failed: not deploying"; cd "$SCRIPT_DIR"; return 1; }
    print_success "Sources check passed"
    
    # Build
    print_step "Building ${site_name}..."
    npm run build || { print_error "Build failed: not deploying"; cd "$SCRIPT_DIR"; return 1; }
    print_success "Build complete"
    
    # Sync to S3
    print_step "Uploading to S3: s3://${bucket}/"
    aws s3 sync dist/ "s3://${bucket}/" \
        --delete \
        --exclude "index.html" \
        --exclude "next/*" \
        --cache-control "max-age=31536000,public"
    
    aws s3 cp dist/index.html "s3://${bucket}/index.html" \
        --cache-control "no-cache,no-store,must-revalidate"
    upload_crawler_files dist "$bucket"
    print_success "Files uploaded to S3"
    
    # Invalidate CloudFront
    print_step "Invalidating CloudFront cache..."
    invalidate_cloudfront "/*" "$dist_id" "$new_dist_id" || { cd "$SCRIPT_DIR"; return 1; }
    print_success "CloudFront invalidations created (old and new name)"
    
    cd "$SCRIPT_DIR"
    print_success "${site_name} deployed!"
    echo "  🤖 https://ai.levelupstudyhub.com"
}

deploy_saa() {
    local site_name="Solutions Architect Study Game"
    local folder="aws-saa-study-game"
    local bucket="saa.aws-study-flashcards-app.com"
    local dist_id="EBOXWN6EUZHKF"
    local new_dist_id="E2QGETZVAOUTUY"  # the same site on levelupstudyhub.com
    local site_path="${SCRIPT_DIR}/${folder}"

    print_header "Deploying: ${site_name}"

    if [ ! -d "$site_path" ]; then
        print_error "Directory not found: $site_path"
        return 1
    fi

    cd "$site_path"
    print_info "Working in: $site_path"

    # Guard: an untracked .env is required — building without it ships with
    # billing switched off and no price labels
    if [ ! -f .env ]; then
        print_error ".env missing in $folder — aborting. Copy it from the main checkout before deploying."
        cd "$SCRIPT_DIR"
        return 1
    fi

    # Install dependencies if needed
    print_step "Checking dependencies..."
    if [ ! -d "node_modules" ]; then
        print_step "Installing dependencies..."
        npm install
    fi
    print_success "Dependencies ready"

    # Every question, card and study guide section must cite an official AWS page checked within a year.
    ensure_deps  # a pull may have added test libraries since the last install
    print_step "Checking every question, card and guide section cites an official AWS source..."
    npm test || { print_error "Tests failed: not deploying"; cd "$SCRIPT_DIR"; return 1; }
    print_success "Sources check passed"

    # Build
    print_step "Building ${site_name}..."
    npm run build || { print_error "Build failed: not deploying"; cd "$SCRIPT_DIR"; return 1; }
    print_success "Build complete"

    # Sync to S3
    print_step "Uploading to S3: s3://${bucket}/"
    aws s3 sync dist/ "s3://${bucket}/" \
        --delete \
        --exclude "index.html" \
        --exclude "next/*" \
        --cache-control "max-age=31536000,public"

    aws s3 cp dist/index.html "s3://${bucket}/index.html" \
        --cache-control "no-cache,no-store,must-revalidate"
    upload_crawler_files dist "$bucket"
    print_success "Files uploaded to S3"

    # Invalidate CloudFront
    print_step "Invalidating CloudFront cache..."
    invalidate_cloudfront "/*" "$dist_id" "$new_dist_id" || { cd "$SCRIPT_DIR"; return 1; }
    print_success "CloudFront invalidations created (old and new name)"

    cd "$SCRIPT_DIR"
    print_success "${site_name} deployed!"
    echo "  🏗️  https://architect.levelupstudyhub.com"
}

deploy_dva() {
    local site_name="Developer Associate Study Game"
    local folder="aws-dva-study-game"
    local bucket="dva.aws-study-flashcards-app.com"
    local dist_id="E2UB744W5YUCTW"
    local new_dist_id="E1AE85QV25KDPD"  # the same site on levelupstudyhub.com
    local site_path="${SCRIPT_DIR}/${folder}"

    print_header "Deploying: ${site_name}"

    if [ ! -d "$site_path" ]; then
        print_error "Directory not found: $site_path"
        return 1
    fi

    cd "$site_path"
    print_info "Working in: $site_path"

    # Guard: an untracked .env is required — building without it ships with
    # billing switched off and no price labels
    if [ ! -f .env ]; then
        print_error ".env missing in $folder — aborting. Copy it from the main checkout before deploying."
        cd "$SCRIPT_DIR"
        return 1
    fi

    # Install dependencies if needed
    print_step "Checking dependencies..."
    if [ ! -d "node_modules" ]; then
        print_step "Installing dependencies..."
        npm install
    fi
    print_success "Dependencies ready"

    # Every question, card and study guide section must cite an official AWS page checked within a year.
    ensure_deps  # a pull may have added test libraries since the last install
    print_step "Checking every question, card and guide section cites an official AWS source..."
    npm test || { print_error "Tests failed: not deploying"; cd "$SCRIPT_DIR"; return 1; }
    print_success "Sources check passed"

    # Build
    print_step "Building ${site_name}..."
    npm run build || { print_error "Build failed: not deploying"; cd "$SCRIPT_DIR"; return 1; }
    print_success "Build complete"

    # Sync to S3
    print_step "Uploading to S3: s3://${bucket}/"
    aws s3 sync dist/ "s3://${bucket}/" \
        --delete \
        --exclude "index.html" \
        --exclude "next/*" \
        --cache-control "max-age=31536000,public"

    aws s3 cp dist/index.html "s3://${bucket}/index.html" \
        --cache-control "no-cache,no-store,must-revalidate"
    upload_crawler_files dist "$bucket"
    print_success "Files uploaded to S3"

    # Invalidate CloudFront
    print_step "Invalidating CloudFront cache..."
    invalidate_cloudfront "/*" "$dist_id" "$new_dist_id" || { cd "$SCRIPT_DIR"; return 1; }
    print_success "CloudFront invalidations created (old and new name)"

    cd "$SCRIPT_DIR"
    print_success "${site_name} deployed!"
    echo "  👨‍💻 https://developer.levelupstudyhub.com"
}

# Coding course sites: one app (aws-coding-courses), built once per course
# with COURSE=<id> into dist/<id>/. Add python/js/typescript the same way.
# Usage: deploy_course <course> <bucket> <distribution id> <public host> [new-name distribution id]
deploy_course() {
    local course="$1"
    local bucket="$2"
    local dist_id="$3"
    local public_host="$4"
    local new_dist_id="${5:-}"  # empty while the site has no levelupstudyhub.com twin
    local site_path="${SCRIPT_DIR}/aws-coding-courses"

    print_header "Deploying: ${course} course"
    cd "$site_path"

    print_step "Checking dependencies..."
    ensure_deps  # a pull may have added test libraries since the last install

    print_step "Testing the practice shell and every task's answer..."
    npm test || { print_error "Tests failed: not deploying"; cd "$SCRIPT_DIR"; return 1; }
    print_success "Tests passed"

    print_step "Building ${course}..."
    COURSE="$course" npm run build || { print_error "Build failed: not deploying"; cd "$SCRIPT_DIR"; return 1; }
    print_success "Build complete"

    print_step "Uploading to S3: s3://${bucket}/"
    aws s3 sync "dist/${course}/" "s3://${bucket}/" \
        --delete \
        --exclude "index.html" \
        --cache-control "max-age=31536000,public"
    aws s3 cp "dist/${course}/index.html" "s3://${bucket}/index.html" \
        --cache-control "no-cache,no-store,must-revalidate"
    upload_crawler_files "dist/${course}" "$bucket"
    print_success "Files uploaded to S3"

    print_step "Invalidating CloudFront cache..."
    invalidate_cloudfront "/*" "$dist_id" "$new_dist_id" || { cd "$SCRIPT_DIR"; return 1; }
    print_success "CloudFront invalidation created"

    cd "$SCRIPT_DIR"
    print_success "${course} course deployed!"
    echo "  💲 https://${public_host}"
}

deploy_bash() {
    deploy_course bash "bash.aws-study-flashcards-app.com" "EYR8XH2CLI1DT" "bash.levelupstudyhub.com" "E1GVBB47Y9R725"
}

deploy_python() {
    deploy_course python "python.aws-study-flashcards-app.com" "E205DY614C5Q4C" "python.levelupstudyhub.com" "E3M8Y7JMGKWB6T"
}

# javascript.aws-study-flashcards-app.com is a bucket that redirects here (E27Y7QTYXZD1SM);
# it serves no files of ours, so it is never invalidated
deploy_js() {
    deploy_course javascript "js.aws-study-flashcards-app.com" "E1JMSZCG8CKTGT" "js.levelupstudyhub.com" "E8AUAQW0X05X2"
}

deploy_typescript() {
    deploy_course typescript "typescript.aws-study-flashcards-app.com" "E2HBJJFM265RJL" "typescript.levelupstudyhub.com" "EYRAVLUIZ7XC4"
}

# dist_id_for <id written in deploy.sh> <host>: that id, else the distribution that answers to <host>
# (looked up by name), else nothing. Prints LOOKUP_FAILED when the AWS CLI call fails.
dist_id_for() {
    if [ -n "$1" ]; then
        echo "$1"
        return
    fi
    local found
    # "|| ..." so a failed AWS call can't end the script silently under set -e
    found=$(aws cloudfront list-distributions \
        --query "DistributionList.Items[?Aliases.Items && contains(Aliases.Items, '$2')].Id | [0]" \
        --output text 2>/dev/null) || { echo "LOOKUP_FAILED"; return 0; }
    if [ -n "$found" ] && [ "$found" != "None" ]; then echo "$found"; fi
    return 0
}

# deploy_new_course <course> <subdomain> <dist id>: a course site made by scripts/create-course-site.mjs
# that answers to its old name only (its levelupstudyhub.com twin doesn't exist yet), so one
# distribution and the old-name address
deploy_new_course() {
    local course="$1" host="$2.aws-study-flashcards-app.com" dist_id="$3"
    if [ "$dist_id" = "LOOKUP_FAILED" ]; then
        print_error "Could not look up the $2. CloudFront distribution (the AWS CLI call failed). Check your credentials, or write its id in deploy.sh."
        return 1
    fi
    if [ -z "$dist_id" ]; then
        print_error "${host} has no CloudFront distribution yet."
        print_info "Create it first: node scripts/create-course-site.mjs --from typescript --to $2 --apply"
        return 1
    fi
    deploy_course "$course" "$host" "$dist_id" "$host"
}

# Tech Spanish ↔ Tech English (COURSE=tech-spanish). Its site is made by
# scripts/create-course-site.mjs, which prints the CloudFront id: write it in
# SPANISH_DIST_ID. Until then the id is looked up by the site's name.
SPANISH_DIST_ID="ED5TOS0C03S4Z"
spanish_dist_id() { dist_id_for "$SPANISH_DIST_ID" "spanish.aws-study-flashcards-app.com"; }

# Old name only: spanish.levelupstudyhub.com does not exist yet (docs/launch-tech-spanish.md)
deploy_spanish() { deploy_new_course tech-spanish spanish "$(spanish_dist_id)"; }

# React for AWS (COURSE=react). Its site was made by scripts/create-course-site.mjs (docs/launch-react.md
# step 1), which printed this CloudFront id. With REACT_DIST_ID empty the id is looked up by the
# site's name, and "all" skips the site while it has none (scripts/deploy.test.mjs tests both).
REACT_DIST_ID="E1K1K0IH4R6SRT"
react_dist_id() { dist_id_for "$REACT_DIST_ID" "react.aws-study-flashcards-app.com"; }

# Old name only: react.levelupstudyhub.com does not exist yet (docs/launch-react.md).
# "all" passes the id it already looked up, so the lookup runs once.
deploy_react() { deploy_new_course react react "${1:-$(react_dist_id)}"; }

# Understanding GIS (COURSE=understanding-gis), the first GIS course, at maps. (docs/launch-understanding-gis.md).
# Its site was made by scripts/create-course-site.mjs (launch step 1, 2026-12-10), which printed this
# CloudFront id. With MAPS_DIST_ID empty the id is looked up by the site's name, and "all" skips the site
# while it has none (scripts/deploy.test.mjs tests both), as for React.
MAPS_DIST_ID="E3U7R8K1R56MNC"
maps_dist_id() { dist_id_for "$MAPS_DIST_ID" "maps.aws-study-flashcards-app.com"; }

# Old name only: maps.levelupstudyhub.com does not exist yet
deploy_maps() { deploy_new_course understanding-gis maps "${1:-$(maps_dist_id)}"; }

# Tech Basics for Everyone (COURSE=tech-basics), the generic IT course, at tech. (docs/launch-tech-basics.md).
# Its site was made by scripts/create-course-site.mjs (launch step 1, 2026-12-09), which printed this
# CloudFront id. With TECH_DIST_ID empty the id is looked up by the site's name, and "all" skips the site
# while it has none (scripts/deploy.test.mjs tests both), as for React.
TECH_DIST_ID="E18BH31RFY2BTM"
tech_dist_id() { dist_id_for "$TECH_DIST_ID" "tech.aws-study-flashcards-app.com"; }

# Old name only: tech.levelupstudyhub.com does not exist yet
deploy_tech() { deploy_new_course tech-basics tech "${1:-$(tech_dist_id)}"; }

# Data Analytics Basics (COURSE=data-analytics-basics), the first data course, at analytics.
# (docs/launch-data-analytics-basics.md). Its site was made by scripts/create-course-site.mjs (launch
# step 1, 2026-12-10), which printed this CloudFront id. With ANALYTICS_DIST_ID empty the id is looked up
# by the site's name, and "all" skips the site while it has none (scripts/deploy.test.mjs tests both),
# as for React and Tech Basics.
ANALYTICS_DIST_ID="E1GE02L9RAWHFW"
analytics_dist_id() { dist_id_for "$ANALYTICS_DIST_ID" "analytics.aws-study-flashcards-app.com"; }

# Old name only: analytics.levelupstudyhub.com does not exist yet
deploy_analytics() { deploy_new_course data-analytics-basics analytics "${1:-$(analytics_dist_id)}"; }

# Working with AI to Level Up Your Career (COURSE=working-with-ai), the flagship of the AI-first catalog,
# at work. (docs/launch-working-with-ai.md). No site yet: "./deploy.sh work" looks the id up by name and
# refuses, with the command that creates the site, while there is none. "all" skips it with a note, and
# no lookup, while WORK_DIST_ID is empty; launch step 1 writes the id here and gives "all" the same
# block as Data Analytics Basics.
WORK_DIST_ID=""
work_dist_id() { dist_id_for "$WORK_DIST_ID" "work.aws-study-flashcards-app.com"; }

# Old name only: work.levelupstudyhub.com does not exist yet
deploy_work() { deploy_new_course working-with-ai work "${1:-$(work_dist_id)}"; }

# AI Security (COURSE=ai-security), the second course of the Work with AI track, at ai-security.
# (docs/launch-ai-security.md). No site yet: "./deploy.sh ai-security" looks the id up by name and
# refuses, with the command that creates the site, while there is none. "all" skips it with a note, and
# no lookup, while AISEC_DIST_ID is empty; launch step 1 writes the id here and gives "all" the same
# block as Data Analytics Basics. ("ai" alone is the AI Practitioner game.)
AISEC_DIST_ID=""
aisec_dist_id() { dist_id_for "$AISEC_DIST_ID" "ai-security.aws-study-flashcards-app.com"; }

# Old name only: ai-security.levelupstudyhub.com does not exist yet
deploy_aisec() { deploy_new_course ai-security ai-security "${1:-$(aisec_dist_id)}"; }

# Working with AI: Nonprofit and Development Edition (COURSE=working-with-ai-nonprofit), the first
# sector edition of the flagship, at work-nonprofit. (docs/launch-nonprofit-editions.md). A separate
# product that shares the flagship's lessons. No site yet: "./deploy.sh work-nonprofit" looks the id up
# by name and refuses, with the command that creates the site, while there is none. "all" skips it with
# a note, and no lookup, while WORKNP_DIST_ID is empty; launch step 2 writes the id here and gives "all"
# the same block as Data Analytics Basics.
WORKNP_DIST_ID=""
worknp_dist_id() { dist_id_for "$WORKNP_DIST_ID" "work-nonprofit.aws-study-flashcards-app.com"; }

# Old name only: work-nonprofit.levelupstudyhub.com does not exist yet
deploy_worknp() { deploy_new_course working-with-ai-nonprofit work-nonprofit "${1:-$(worknp_dist_id)}"; }

# AI Security: Nonprofit Edition (COURSE=ai-security-nonprofit), the first sector edition of AI Security,
# at ai-security-nonprofit. (docs/launch-nonprofit-editions.md). Same rules as work-nonprofit above:
# looked up by name on its own, skipped by "all" with a note while AISECNP_DIST_ID is empty.
AISECNP_DIST_ID=""
aisecnp_dist_id() { dist_id_for "$AISECNP_DIST_ID" "ai-security-nonprofit.aws-study-flashcards-app.com"; }

# Old name only: ai-security-nonprofit.levelupstudyhub.com does not exist yet
deploy_aisecnp() { deploy_new_course ai-security-nonprofit ai-security-nonprofit "${1:-$(aisecnp_dist_id)}"; }

# Working with AI: Finance Edition (COURSE=working-with-ai-finance), the second sector edition of the
# flagship, at work-finance. (docs/launch-finance-editions.md). Same rules as work-nonprofit above:
# looked up by name on its own, skipped by "all" with a note while WORKFIN_DIST_ID is empty; launch
# step 2 writes the id here and gives "all" the same block as Data Analytics Basics.
WORKFIN_DIST_ID=""
workfin_dist_id() { dist_id_for "$WORKFIN_DIST_ID" "work-finance.aws-study-flashcards-app.com"; }

# Old name only: work-finance.levelupstudyhub.com does not exist yet
deploy_workfin() { deploy_new_course working-with-ai-finance work-finance "${1:-$(workfin_dist_id)}"; }

# AI Security: Finance Edition (COURSE=ai-security-finance), the second sector edition of AI Security,
# at ai-security-finance. (docs/launch-finance-editions.md). Same rules as work-nonprofit above:
# looked up by name on its own, skipped by "all" with a note while AISECFIN_DIST_ID is empty.
AISECFIN_DIST_ID=""
aisecfin_dist_id() { dist_id_for "$AISECFIN_DIST_ID" "ai-security-finance.aws-study-flashcards-app.com"; }

# Old name only: ai-security-finance.levelupstudyhub.com does not exist yet
deploy_aisecfin() { deploy_new_course ai-security-finance ai-security-finance "${1:-$(aisecfin_dist_id)}"; }

# AI Security: Healthcare Back Office Edition (COURSE=ai-security-healthcare), the third sector edition
# of AI Security, at ai-security-healthcare. (docs/launch-healthcare-government-editions.md). Same rules
# as work-nonprofit above: looked up by name on its own, skipped by "all" with a note while
# AISECHC_DIST_ID is empty.
AISECHC_DIST_ID=""
aisechc_dist_id() { dist_id_for "$AISECHC_DIST_ID" "ai-security-healthcare.aws-study-flashcards-app.com"; }

# Old name only: ai-security-healthcare.levelupstudyhub.com does not exist yet
deploy_aisechc() { deploy_new_course ai-security-healthcare ai-security-healthcare "${1:-$(aisechc_dist_id)}"; }

# AI Security: Government and Public Sector Edition (COURSE=ai-security-government), the fourth sector
# edition of AI Security, at ai-security-government. (docs/launch-healthcare-government-editions.md).
# Same rules as work-nonprofit above: looked up by name on its own, skipped by "all" with a note while
# AISECGOV_DIST_ID is empty.
AISECGOV_DIST_ID=""
aisecgov_dist_id() { dist_id_for "$AISECGOV_DIST_ID" "ai-security-government.aws-study-flashcards-app.com"; }

# Old name only: ai-security-government.levelupstudyhub.com does not exist yet
deploy_aisecgov() { deploy_new_course ai-security-government ai-security-government "${1:-$(aisecgov_dist_id)}"; }

# Working with AI: Corporate Edition (COURSE=working-with-ai-corporate), a sector edition of Working
# with AI, at work-corporate. (docs/launch-corporate-tech-editions.md). Same rules as work-nonprofit
# above: looked up by name on its own, skipped by "all" with a note while WORKCORP_DIST_ID is empty.
WORKCORP_DIST_ID=""
workcorp_dist_id() { dist_id_for "$WORKCORP_DIST_ID" "work-corporate.aws-study-flashcards-app.com"; }

# Old name only: work-corporate.levelupstudyhub.com does not exist yet
deploy_workcorp() { deploy_new_course working-with-ai-corporate work-corporate "${1:-$(workcorp_dist_id)}"; }

# Working with AI: Tech Edition (COURSE=working-with-ai-tech), a sector edition of Working with AI,
# at work-tech. (docs/launch-corporate-tech-editions.md). Same rules as work-nonprofit above: looked
# up by name on its own, skipped by "all" with a note while WORKTECH_DIST_ID is empty.
WORKTECH_DIST_ID=""
worktech_dist_id() { dist_id_for "$WORKTECH_DIST_ID" "work-tech.aws-study-flashcards-app.com"; }

# Old name only: work-tech.levelupstudyhub.com does not exist yet
deploy_worktech() { deploy_new_course working-with-ai-tech work-tech "${1:-$(worktech_dist_id)}"; }

# Working with AI: Data Edition (COURSE=working-with-ai-data), a sector edition of Working with AI,
# at work-data. (docs/launch-data-edition.md). Same rules as work-nonprofit above: looked up by name
# on its own, skipped by "all" with a note while WORKDATA_DIST_ID is empty.
WORKDATA_DIST_ID=""
workdata_dist_id() { dist_id_for "$WORKDATA_DIST_ID" "work-data.aws-study-flashcards-app.com"; }

# Old name only: work-data.levelupstudyhub.com does not exist yet
deploy_workdata() { deploy_new_course working-with-ai-data work-data "${1:-$(workdata_dist_id)}"; }

deploy_tutorials() {
    local site_name="Tutorials (Cognito-gated, static)"
    local site_path="${HOME}/dev/aws/tutorials-site/site"
    local bucket="tutorials-aws-study-flashcards-app-418272768335"
    local dist_id="E24YKUY1M23PV0"
    local new_dist_id="E3F0ZP2LBB09SZ"  # the same site on levelupstudyhub.com
    local html=(--content-type "text/html; charset=utf-8" --cache-control "public, max-age=300")

    print_header "Deploying: ${site_name}"
    if [ ! -d "$site_path" ]; then
        print_error "Directory not found: $site_path"
        return 1
    fi

    print_step "Uploading pages to s3://${bucket}/"
    aws s3 cp "$site_path/index.html" "s3://${bucket}/index.html" "${html[@]}"
    for page in "$site_path"/*/index.html(N); do
        local slug="${page:h:t}"
        # Private S3 + OAC won't resolve /slug -> /slug/index.html, so upload both keys
        aws s3 cp "$page" "s3://${bucket}/${slug}/index.html" "${html[@]}"
        aws s3 cp "$page" "s3://${bucket}/${slug}" "${html[@]}"
        print_info "  /${slug}"
    done
    print_success "Files uploaded to S3"

    print_step "Invalidating CloudFront cache..."
    invalidate_cloudfront "/*" "$dist_id" "$new_dist_id" || return 1
    print_success "CloudFront invalidations created (old and new name)"
    print_success "${site_name} deployed!"
    echo "  📚 https://tutorials.levelupstudyhub.com"
}

# Hidden test builds at <site>/next/ (sign-in switch, migration step 2).
# Built with base /next/ into dist-next/; normal deploys leave next/ alone.
deploy_next() {
    print_header "Deploying hidden test versions (/next/)"
    local failed=0
    local entry folder bucket dist_id
    for entry in \
        "aws-study-homepage aws-study-flashcards-app-home E3D126UT3L72OL levelupstudyhub.com EQQAL9UJ4QD8M" \
        "aws-cloud-practitioner-game cloud.aws-study-flashcards-app.com E6NUXKK8FTCR1 cloud.levelupstudyhub.com EDFO69NOBW3ND" \
        "aws-ai-study-game ai.aws-study-flashcards-app.com E23TPCWLVKFC65 ai.levelupstudyhub.com E10Z4YFFKV0730" \
        "aws-saa-study-game saa.aws-study-flashcards-app.com EBOXWN6EUZHKF architect.levelupstudyhub.com E2QGETZVAOUTUY" \
        "aws-dva-study-game dva.aws-study-flashcards-app.com E2UB744W5YUCTW developer.levelupstudyhub.com E1AE85QV25KDPD"; do
        local parts=(${=entry})
        folder=${parts[1]}; bucket=${parts[2]}; dist_id=${parts[3]}
        print_step "${folder} -> https://${parts[4]}/next/"
        cd "${SCRIPT_DIR}/${folder}" || { failed=$((failed + 1)); continue; }
        if [ ! -f .env ]; then
            print_error ".env missing in $folder — skipping"
            failed=$((failed + 1)); cd "$SCRIPT_DIR"; continue
        fi
        ensure_deps  # a pull may have added a dependency the build needs
        if npx vite build --base=/next/ --outDir dist-next --emptyOutDir > /dev/null; then
            aws s3 sync dist-next/ "s3://${bucket}/next/" --delete --exclude "index.html" --exclude "*/index.html" \
                --cache-control "max-age=31536000,public" > /dev/null
            aws s3 cp dist-next/index.html "s3://${bucket}/next/index.html" \
                --cache-control "no-cache,no-store,must-revalidate" > /dev/null
            # Folder pages (the hub's gis/index.html) get no-cache too, like deploy_hub
            local next_page
            for next_page in dist-next/*/index.html(N); do
                aws s3 cp "$next_page" "s3://${bucket}/next/${next_page#dist-next/}" \
                    --cache-control "no-cache,no-store,must-revalidate" --content-type "text/html; charset=utf-8" > /dev/null
            done
            # parts[5] is the new-name distribution: the printed address is on it
            if invalidate_cloudfront "/next/*" "$dist_id" "${parts[5]}"; then
                print_success "${parts[4]}/next/"
            else
                failed=$((failed + 1))
            fi
        else
            print_error "Build failed: $folder"; failed=$((failed + 1))
        fi
        cd "$SCRIPT_DIR"
    done
    [ $failed -eq 0 ] && print_success "All 5 test versions deployed" || { print_error "$failed failed"; return 1; }
}

# Weekly newsletter: upload newsletter/issues/*.md to the newsletter bucket
# and email a preview of the next issue to Nico. See newsletter/README.md.
deploy_newsletter() {
    print_header "Uploading newsletter issues"
    local outputs bucket fn
    outputs=$(aws cloudformation describe-stacks --stack-name StudyHubBackend \
        --query "Stacks[0].Outputs[?OutputKey=='NewsletterBucketName' || OutputKey=='NewsletterFunctionName'].[OutputKey,OutputValue]" --output text)
    bucket=$(echo "$outputs" | awk '$1=="NewsletterBucketName"{print $2}')
    fn=$(echo "$outputs" | awk '$1=="NewsletterFunctionName"{print $2}')
    if [ -z "$bucket" ] || [ -z "$fn" ]; then
        print_error "Newsletter bucket not found. Deploy aws-backend (cdk deploy) first."
        return 1
    fi
    print_step "Syncing newsletter/issues/ (files starting with _ are skipped)"
    aws s3 sync "${SCRIPT_DIR}/newsletter/issues/" "s3://${bucket}/issues/" --delete \
        --exclude "*" --include "[0-9]*.md" --content-type "text/markdown; charset=utf-8"
    print_step "Emailing a preview of the next issue to nico@nico-tek.com"
    aws lambda invoke --function-name "$fn" --cli-binary-format raw-in-base64-out \
        --payload '{"action":"preview","to":"nico@nico-tek.com"}' /dev/stdout | head -1
    echo ""
    print_success "Issues uploaded. They go out Tuesdays at 9:00 Eastern."
}

# run_site <key> <function>: deploy one site and remember how it ended, for the summary of "all"
run_site() {
    local key="$1"
    shift
    if "$@"; then
        site_status[$key]=ok
    else
        site_status[$key]=failed
        failed=$((failed + 1))
    fi
}

# summary_line <key> <label and address>: a failed site must not look deployed
summary_line() {
    case "${site_status[$1]}" in
        ok) echo "  ${GREEN}✓${NC} $2" ;;
        skipped) echo "  - $2  (skipped)" ;;
        *) echo "  ${RED}✗ $2  NOT deployed: still the previous version${NC}" ;;
    esac
}

deploy_all() {
    print_header "Deploying ALL Sites"
    
    local start_time=$(date +%s)
    local failed=0
    typeset -A site_status
    
    run_site hub deploy_hub
    echo ""
    run_site cloud deploy_cloud
    echo ""
    run_site ai deploy_ai
    echo ""
    run_site saa deploy_saa
    echo ""
    run_site dva deploy_dva
    echo ""
    run_site bash deploy_bash
    echo ""
    run_site python deploy_python
    echo ""
    run_site js deploy_js
    echo ""
    run_site typescript deploy_typescript
    echo ""
    local spanish_id
    spanish_id=$(spanish_dist_id)
    if [ -n "$spanish_id" ]; then
        run_site spanish deploy_spanish
    else
        site_status[spanish]=skipped
        print_info "Skipping Tech Spanish: its site isn't created yet (scripts/create-course-site.mjs)"
    fi
    echo ""
    local react_id
    react_id=$(react_dist_id)
    if [ "$react_id" = "LOOKUP_FAILED" ]; then
        # Not created yet as far as "all" can tell: a site that may not exist must not fail every other one.
        # Once REACT_DIST_ID is written in this file there is no lookup, and a failure counts as usual.
        site_status[react]=skipped
        print_error "Skipping React for AWS: could not look up its CloudFront distribution (the AWS CLI call failed). Check your credentials; once the site exists, write its id in REACT_DIST_ID."
    elif [ -n "$react_id" ]; then
        run_site react deploy_react "$react_id"
    else
        site_status[react]=skipped
        print_info "Skipping React for AWS: its site isn't created yet (docs/launch-react.md)"
    fi
    echo ""
    local tech_id
    tech_id=$(tech_dist_id)
    if [ "$tech_id" = "LOOKUP_FAILED" ]; then
        # The same rule as React: a site that may not exist must not fail every other one.
        site_status[tech]=skipped
        print_error "Skipping Tech Basics: could not look up its CloudFront distribution (the AWS CLI call failed). Check your credentials; once the site exists, write its id in TECH_DIST_ID."
    elif [ -n "$tech_id" ]; then
        run_site tech deploy_tech "$tech_id"
    else
        site_status[tech]=skipped
        print_info "Skipping Tech Basics: its site isn't created yet (docs/launch-tech-basics.md)"
    fi
    echo ""
    local maps_id
    maps_id=$(maps_dist_id)
    if [ "$maps_id" = "LOOKUP_FAILED" ]; then
        # The same rule as React: a site that may not exist must not fail every other one.
        site_status[maps]=skipped
        print_error "Skipping Understanding GIS: could not look up its CloudFront distribution (the AWS CLI call failed). Check your credentials; once the site exists, write its id in MAPS_DIST_ID."
    elif [ -n "$maps_id" ]; then
        run_site maps deploy_maps "$maps_id"
    else
        site_status[maps]=skipped
        print_info "Skipping Understanding GIS: its site isn't created yet (docs/launch-understanding-gis.md)"
    fi
    echo ""
    local analytics_id
    analytics_id=$(analytics_dist_id)
    if [ "$analytics_id" = "LOOKUP_FAILED" ]; then
        # The same rule as React: a site that may not exist must not fail every other one.
        site_status[analytics]=skipped
        print_error "Skipping Data Analytics Basics: could not look up its CloudFront distribution (the AWS CLI call failed). Check your credentials; once the site exists, write its id in ANALYTICS_DIST_ID."
    elif [ -n "$analytics_id" ]; then
        run_site analytics deploy_analytics "$analytics_id"
    else
        site_status[analytics]=skipped
        print_info "Skipping Data Analytics Basics: its site isn't created yet (docs/launch-data-analytics-basics.md)"
    fi
    echo ""
    if [ -z "$WORK_DIST_ID" ]; then
        # Not created yet: no lookup, no summary line (launch step 1 adds both, as for Data Analytics Basics)
        print_info "Skipping Working with AI: its site isn't created yet and WORK_DIST_ID is empty (docs/launch-working-with-ai.md)"
    else
        run_site work deploy_work "$WORK_DIST_ID"
    fi
    echo ""
    if [ -z "$AISEC_DIST_ID" ]; then
        # Not created yet: no lookup, no summary line (launch step 1 adds both, as for Data Analytics Basics)
        print_info "Skipping AI Security: its site isn't created yet and AISEC_DIST_ID is empty (docs/launch-ai-security.md)"
    else
        run_site aisec deploy_aisec "$AISEC_DIST_ID"
    fi
    echo ""
    if [ -z "$WORKNP_DIST_ID" ]; then
        # Not created yet: no lookup, no summary line (launch step 2 adds both, as for Data Analytics Basics)
        print_info "Skipping Working with AI: Nonprofit and Development Edition: its site isn't created yet and WORKNP_DIST_ID is empty (docs/launch-nonprofit-editions.md)"
    else
        run_site worknp deploy_worknp "$WORKNP_DIST_ID"
    fi
    echo ""
    if [ -z "$AISECNP_DIST_ID" ]; then
        # Not created yet: no lookup, no summary line (launch step 2 adds both, as for Data Analytics Basics)
        print_info "Skipping AI Security: Nonprofit Edition: its site isn't created yet and AISECNP_DIST_ID is empty (docs/launch-nonprofit-editions.md)"
    else
        run_site aisecnp deploy_aisecnp "$AISECNP_DIST_ID"
    fi
    echo ""
    if [ -z "$WORKFIN_DIST_ID" ]; then
        # Not created yet: no lookup, no summary line (launch step 2 adds both, as for Data Analytics Basics)
        print_info "Skipping Working with AI: Finance Edition: its site isn't created yet and WORKFIN_DIST_ID is empty (docs/launch-finance-editions.md)"
    else
        run_site workfin deploy_workfin "$WORKFIN_DIST_ID"
    fi
    echo ""
    if [ -z "$AISECFIN_DIST_ID" ]; then
        # Not created yet: no lookup, no summary line (launch step 2 adds both, as for Data Analytics Basics)
        print_info "Skipping AI Security: Finance Edition: its site isn't created yet and AISECFIN_DIST_ID is empty (docs/launch-finance-editions.md)"
    else
        run_site aisecfin deploy_aisecfin "$AISECFIN_DIST_ID"
    fi
    echo ""
    if [ -z "$AISECHC_DIST_ID" ]; then
        # Not created yet: no lookup, no summary line (launch step 2 adds both, as for Data Analytics Basics)
        print_info "Skipping AI Security: Healthcare Back Office Edition: its site isn't created yet and AISECHC_DIST_ID is empty (docs/launch-healthcare-government-editions.md)"
    else
        run_site aisechc deploy_aisechc "$AISECHC_DIST_ID"
    fi
    echo ""
    if [ -z "$AISECGOV_DIST_ID" ]; then
        # Not created yet: no lookup, no summary line (launch step 2 adds both, as for Data Analytics Basics)
        print_info "Skipping AI Security: Government and Public Sector Edition: its site isn't created yet and AISECGOV_DIST_ID is empty (docs/launch-healthcare-government-editions.md)"
    else
        run_site aisecgov deploy_aisecgov "$AISECGOV_DIST_ID"
    fi
    echo ""
    if [ -z "$WORKCORP_DIST_ID" ]; then
        # Not created yet: no lookup, no summary line (launch step 2 adds both, as for Data Analytics Basics)
        print_info "Skipping Working with AI: Corporate Edition: its site isn't created yet and WORKCORP_DIST_ID is empty (docs/launch-corporate-tech-editions.md)"
    else
        run_site workcorp deploy_workcorp "$WORKCORP_DIST_ID"
    fi
    echo ""
    if [ -z "$WORKTECH_DIST_ID" ]; then
        # Not created yet: no lookup, no summary line (launch step 2 adds both, as for Data Analytics Basics)
        print_info "Skipping Working with AI: Tech Edition: its site isn't created yet and WORKTECH_DIST_ID is empty (docs/launch-corporate-tech-editions.md)"
    else
        run_site worktech deploy_worktech "$WORKTECH_DIST_ID"
    fi
    echo ""
    if [ -z "$WORKDATA_DIST_ID" ]; then
        # Not created yet: no lookup, no summary line (launch step 2 adds both, as for Data Analytics Basics)
        print_info "Skipping Working with AI: Data Edition: its site isn't created yet and WORKDATA_DIST_ID is empty (docs/launch-data-edition.md)"
    else
        run_site workdata deploy_workdata "$WORKDATA_DIST_ID"
    fi
    echo ""
    run_site tutorials deploy_tutorials

    local end_time=$(date +%s)
    local duration=$((end_time - start_time))

    if [ $failed -eq 0 ]; then
        print_header "Deployment Complete!"
        echo ""
        print_success "All sites deployed successfully in ${duration} seconds"
    else
        print_header "Deployment finished with failures"
        echo ""
        print_error "$failed deployment(s) failed: scroll up to each site's first ✗ for the reason"
    fi
    echo ""
    summary_line hub "🌐 Hub:   https://levelupstudyhub.com"
    summary_line cloud "☁️  Cloud: https://cloud.levelupstudyhub.com"
    summary_line ai "🤖 AI:    https://ai.levelupstudyhub.com"
    summary_line saa "🏗️  Architect: https://architect.levelupstudyhub.com"
    summary_line dva "👨‍💻 Developer: https://developer.levelupstudyhub.com"
    summary_line bash "💲 Bash:  https://bash.levelupstudyhub.com"
    summary_line python "🐍 Python: https://python.levelupstudyhub.com"
    summary_line js "🟨 JavaScript: https://js.levelupstudyhub.com"
    summary_line typescript "🔷 TypeScript: https://typescript.levelupstudyhub.com"
    summary_line spanish "ñ  Tech Spanish: https://spanish.aws-study-flashcards-app.com"
    summary_line react "⚛️  React: https://react.aws-study-flashcards-app.com"
    summary_line tech "🧰 Tech Basics: https://tech.aws-study-flashcards-app.com"
    summary_line maps "🗺️  GIS: https://maps.aws-study-flashcards-app.com"
    summary_line analytics "📊 Data Analytics: https://analytics.aws-study-flashcards-app.com"
    if [ -n "$WORK_DIST_ID" ]; then
        summary_line work "🤝 Working with AI: https://work.aws-study-flashcards-app.com"
    fi
    if [ -n "$AISEC_DIST_ID" ]; then
        summary_line aisec "🔐 AI Security: https://ai-security.aws-study-flashcards-app.com"
    fi
    if [ -n "$WORKNP_DIST_ID" ]; then
        summary_line worknp "🌱 Working with AI (Nonprofit): https://work-nonprofit.aws-study-flashcards-app.com"
    fi
    if [ -n "$AISECNP_DIST_ID" ]; then
        summary_line aisecnp "🛡️  AI Security (Nonprofit): https://ai-security-nonprofit.aws-study-flashcards-app.com"
    fi
    if [ -n "$WORKFIN_DIST_ID" ]; then
        summary_line workfin "📈 Working with AI (Finance): https://work-finance.aws-study-flashcards-app.com"
    fi
    if [ -n "$AISECFIN_DIST_ID" ]; then
        summary_line aisecfin "🔏 AI Security (Finance): https://ai-security-finance.aws-study-flashcards-app.com"
    fi
    if [ -n "$AISECHC_DIST_ID" ]; then
        summary_line aisechc "🩺 AI Security (Healthcare): https://ai-security-healthcare.aws-study-flashcards-app.com"
    fi
    if [ -n "$AISECGOV_DIST_ID" ]; then
        summary_line aisecgov "🏛️  AI Security (Government): https://ai-security-government.aws-study-flashcards-app.com"
    fi
    if [ -n "$WORKCORP_DIST_ID" ]; then
        summary_line workcorp "🏢 Working with AI (Corporate): https://work-corporate.aws-study-flashcards-app.com"
    fi
    if [ -n "$WORKTECH_DIST_ID" ]; then
        summary_line worktech "🛠️  Working with AI (Tech): https://work-tech.aws-study-flashcards-app.com"
    fi
    if [ -n "$WORKDATA_DIST_ID" ]; then
        summary_line workdata "🧮 Working with AI (Data): https://work-data.aws-study-flashcards-app.com"
    fi
    summary_line tutorials "📚 Tuts:  https://tutorials.levelupstudyhub.com"
    echo ""
    print_info "CloudFront invalidations may take 1-2 minutes to propagate"
    echo ""
    [ $failed -eq 0 ] || return 1  # a failed site makes "all" exit non-zero
}

# =============================================================================
# Main Entry Point
# =============================================================================

# Check for AWS CLI
if ! command -v aws &> /dev/null; then
    print_error "AWS CLI not found. Please install it first."
    exit 1
fi

# Parse command line arguments
case "${1:-}" in
    all)
        deploy_all
        ;;
    hub)
        deploy_hub
        ;;
    cloud)
        deploy_cloud
        ;;
    ai)
        deploy_ai
        ;;
    saa)
        deploy_saa
        ;;
    dva)
        deploy_dva
        ;;
    bash)
        deploy_bash
        ;;
    python)
        deploy_python
        ;;
    js|javascript)
        deploy_js
        ;;
    typescript|ts)
        deploy_typescript
        ;;
    spanish|tech-spanish)
        deploy_spanish
        ;;
    react)
        deploy_react
        ;;
    maps|understanding-gis)
        deploy_maps
        ;;
    tech|tech-basics)
        deploy_tech
        ;;
    analytics|data-analytics-basics)
        deploy_analytics
        ;;
    work|working-with-ai)
        deploy_work
        ;;
    ai-security|aisec)
        deploy_aisec
        ;;
    work-nonprofit|worknp)
        deploy_worknp
        ;;
    ai-security-nonprofit|aisecnp)
        deploy_aisecnp
        ;;
    work-finance|workfin)
        deploy_workfin
        ;;
    ai-security-finance|aisecfin)
        deploy_aisecfin
        ;;
    ai-security-healthcare|aisechc)
        deploy_aisechc
        ;;
    ai-security-government|aisecgov)
        deploy_aisecgov
        ;;
    work-corporate|workcorp)
        deploy_workcorp
        ;;
    work-tech|worktech)
        deploy_worktech
        ;;
    work-data|workdata)
        deploy_workdata
        ;;
    tutorials|tuts)
        deploy_tutorials
        ;;
    next)
        deploy_next
        ;;
    newsletter)
        deploy_newsletter
        ;;
    -h|--help)
        echo "Usage: $0 [all|hub|cloud|ai|saa|dva|bash|python|js|typescript|spanish|react|maps|tech|analytics|work|ai-security|work-nonprofit|ai-security-nonprofit|work-finance|ai-security-finance|ai-security-healthcare|ai-security-government|work-corporate|work-tech|work-data|tutorials|next|newsletter]"
        echo ""
        echo "Options:"
        echo "  all    Deploy every site (Tech Spanish and React once their sites exist)"
        echo "  hub    Deploy Study Hub Homepage only"
        echo "  cloud  Deploy Cloud Practitioner Game only"
        echo "  ai     Deploy AI Study Game only"
        echo "  saa    Deploy Solutions Architect Study Game only"
        echo "  dva    Deploy Developer Associate Study Game only"
        echo "  bash   Deploy the Bash for AWS course site only"
        echo "  python Deploy the Python for AWS course site only"
        echo "  js     Deploy the JavaScript for AWS course site only"
        echo "  typescript  Deploy the TypeScript for AWS course site only"
        echo "  spanish     Deploy the Tech Spanish ↔ Tech English course site only"
        echo "  react       Deploy the React for AWS course site only (once its site exists)"
        echo "  maps        Deploy the Understanding GIS course site only"
        echo "  tech        Deploy the Tech Basics for Everyone course site only"
        echo "  analytics   Deploy the Data Analytics Basics course site only"
        echo "  work        Deploy the Working with AI course site only (once its site exists; skipped by all until then)"
        echo "  ai-security Deploy the AI Security course site only (once its site exists; skipped by all until then)"
        echo "  work-nonprofit  Deploy Working with AI: Nonprofit and Development Edition only (once its site exists; skipped by all until then)"
        echo "  ai-security-nonprofit  Deploy AI Security: Nonprofit Edition only (once its site exists; skipped by all until then)"
        echo "  work-finance  Deploy Working with AI: Finance Edition only (once its site exists; skipped by all until then)"
        echo "  ai-security-finance  Deploy AI Security: Finance Edition only (once its site exists; skipped by all until then)"
        echo "  ai-security-healthcare  Deploy AI Security: Healthcare Back Office Edition only (once its site exists; skipped by all until then)"
        echo "  ai-security-government  Deploy AI Security: Government and Public Sector Edition only (once its site exists; skipped by all until then)"
        echo "  work-corporate  Deploy Working with AI: Corporate Edition only (once its site exists; skipped by all until then)"
        echo "  work-tech  Deploy Working with AI: Tech Edition only (once its site exists; skipped by all until then)"
        echo "  work-data  Deploy Working with AI: Data Edition only (once its site exists; skipped by all until then)"
        echo "  tutorials  Deploy Tutorials site only (static, no build)"
        echo "  next   Deploy hidden test versions of the 5 apps at /next/"
        echo "  newsletter  Upload newsletter issues and email a preview of the next one"
        echo ""
        ;;
    "")
        echo ""
        echo "Level Up Study Hub Deployment"
        echo "============================="
        echo ""
        echo "  1) all    - Deploy ALL sites"
        echo "  2) hub    - Study Hub Homepage"
        echo "  3) cloud  - Cloud Practitioner Game"
        echo "  4) ai     - AI Study Game"
        echo "  5) saa    - Solutions Architect Study Game"
        echo "  6) dva    - Developer Associate Study Game"
        echo "  7) tutorials - Tutorials site"
        echo "  8) bash   - Bash for AWS course"
        echo "  9) python - Python for AWS course"
        echo "  10) js    - JavaScript for AWS course"
        echo "  11) typescript - TypeScript for AWS course"
        echo "  12) spanish - Tech Spanish ↔ Tech English course"
        echo "  13) react - React for AWS course"
        echo "  14) maps  - Understanding GIS course"
        echo "  15) tech  - Tech Basics for Everyone course"
        echo "  16) analytics - Data Analytics Basics course"
        echo "  17) work  - Working with AI to Level Up Your Career course"
        echo "  18) ai-security - AI Security course"
        echo "  19) work-nonprofit - Working with AI: Nonprofit and Development Edition"
        echo "  20) ai-security-nonprofit - AI Security: Nonprofit Edition"
        echo "  21) work-finance - Working with AI: Finance Edition"
        echo "  22) ai-security-finance - AI Security: Finance Edition"
        echo "  23) ai-security-healthcare - AI Security: Healthcare Back Office Edition"
        echo "  24) ai-security-government - AI Security: Government and Public Sector Edition"
        echo "  25) work-corporate - Working with AI: Corporate Edition"
        echo "  26) work-tech - Working with AI: Tech Edition"
        echo "  27) work-data - Working with AI: Data Edition"
        echo ""
        read "choice?Enter choice [all/hub/cloud/ai/saa/dva/tutorials/bash/python/js/typescript/spanish/react/maps/tech/analytics/work/ai-security/work-nonprofit/ai-security-nonprofit/work-finance/ai-security-finance/ai-security-healthcare/ai-security-government/work-corporate/work-tech/work-data]: "
        
        case $choice in
            1|all) deploy_all ;;
            2|hub) deploy_hub ;;
            3|cloud) deploy_cloud ;;
            4|ai) deploy_ai ;;
            5|saa) deploy_saa ;;
            6|dva) deploy_dva ;;
            7|tutorials|tuts) deploy_tutorials ;;
            8|bash) deploy_bash ;;
            9|python) deploy_python ;;
            10|js|javascript) deploy_js ;;
            11|typescript|ts) deploy_typescript ;;
            12|spanish|tech-spanish) deploy_spanish ;;
            13|react) deploy_react ;;
            14|maps|understanding-gis) deploy_maps ;;
            15|tech|tech-basics) deploy_tech ;;
            16|analytics|data-analytics-basics) deploy_analytics ;;
            17|work|working-with-ai) deploy_work ;;
            18|ai-security|aisec) deploy_aisec ;;
            19|work-nonprofit|worknp) deploy_worknp ;;
            20|ai-security-nonprofit|aisecnp) deploy_aisecnp ;;
            21|work-finance|workfin) deploy_workfin ;;
            22|ai-security-finance|aisecfin) deploy_aisecfin ;;
            23|ai-security-healthcare|aisechc) deploy_aisechc ;;
            24|ai-security-government|aisecgov) deploy_aisecgov ;;
            25|work-corporate|workcorp) deploy_workcorp ;;
            26|work-tech|worktech) deploy_worktech ;;
            27|work-data|workdata) deploy_workdata ;;
            *) print_error "Invalid choice" ;;
        esac
        ;;
    *)
        print_error "Unknown option: $1"
        echo "Run '$0 --help' for usage information."
        exit 1
        ;;
esac
