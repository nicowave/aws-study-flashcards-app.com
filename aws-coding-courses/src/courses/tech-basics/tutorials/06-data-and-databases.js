// Tutorial 6: data and databases in plain words. Tables, rows, columns and keys; why a
// spreadsheet isn't a database; backup versus sync; a "the numbers don't match" ticket
// (duplicates with no unique key); then the learner traces where one of their team's
// numbers really comes from. Points forward to the Data Analytics track.
//
// Facts read on 2026-12-08 (re-read them when editing this tutorial):
// - comptia.org Tech+ page, "Data and database fundamentals (13%)": "Database concepts:
//   relational vs. non-relational, tables, rows, fields, primary/foreign keys"; "Backup
//   concepts: file and system backups, local vs. cloud storage."
// - support.microsoft.com/access/database-basics: "A database is a tool for collecting and
//   organizing information"; a table "is similar in appearance to a spreadsheet, in that data is
//   stored in rows and columns"; "Each row in a table is referred to as a record"; "Fields
//   correspond to the columns"; "As the list grows bigger, redundancies and inconsistencies begin
//   to appear in the data."
// - support.microsoft.com, "Using Access or Excel to manage your data": "Access is better for
//   managing data ... Excel is generally better for analyzing data"; referential integrity, and
//   "because Excel doesn't support relational data, it can't support referential integrity".
// - support.microsoft.com, "Add or change a table's primary key in Access": "A primary key is a
//   field or set of fields with values that are unique throughout a table"; "Access also ensures
//   that every record has a value in the primary key field"; "Often, a unique identification number
//   ... serves as a primary key"; "A foreign key, simply stated, is another table's primary key";
//   a name "might not be reliably unique, and may change", phone and e-mail "Likely to change".
// - support.microsoft.com, "Using Access or Excel": "In a relational database, you organize your
//   information into multiple tables"; "If you use Access to store your data and Excel to analyze
//   it, you can gain the benefits of both programs." "Access specifications": 2 gigabytes per file.
// - OneDrive restore (30 / 93 days) and version history (30 days): see Tutorial 2's sources.
// - support.microsoft.com, "Excel specifications and limits": "1,048,576 rows by 16,384 columns".
// - support.google.com/drive/answer/37603: "Up to 20 million cells or 100MB" for Google Sheets.
// - csrc.nist.gov glossary, backup: "A copy of files and programs made to facilitate recovery if
//   necessary."
// - support.microsoft.com, "Sync your computer's files and folders with OneDrive": "If you add,
//   change, or delete a file or folder in your OneDrive folder, the file or folder is added,
//   changed, or deleted on the OneDrive website and vice versa."
// - cisa.gov, "Data Backup Options" (PDF, undated): 3-2-1: "Keep 3 copies of any important file:
//   1 primary and 2 backups ... 2 different media types ... Store 1 copy offsite".
// Re-checked by an independent reviewer the same day.
// Microsoft's Windows Backup page calls folder sync to OneDrive a "backup": the lesson keeps
// NIST's meaning (a copy for recovery) and says sync alone copies deletions.
//
// The "check the AI" step (an AI mixed up a backup with a sync) is in checkTheAi.js.

import { dataAndDatabasesAi } from './checkTheAi';

const dataAndDatabases = {
  slug: 'data-and-databases',
  number: 6,
  title: 'Data and databases in plain words',
  situation: 'Kim\'s sales spreadsheet says the company has 212 customers. The billing system says 198. Her manager wants one number by Friday. Neither system is broken: they store the same customers in different ways, and only one of them can tell two customers apart for certain.',
  level: 'Beginner',
  hours: 1,
  skills: ['tables, rows and columns', 'primary and foreign keys', 'spreadsheet or database', 'backup or sync'],
  overview: 'Learn how a database stores data (tables, rows, columns and keys), when a spreadsheet stops being enough, and why a synced folder is not a backup. Then work a "the numbers don\'t match" ticket and trace where one of your team\'s numbers really comes from.',
  steps: [
    {
      id: 'tables-and-keys',
      kind: 'read',
      title: 'Tables, rows, columns and keys',
      minutes: 7,
      body: `**Why first.** Every report your team reads, every list of customers, orders or tickets, comes out of a table somewhere. If you know how tables are built, you can tell a number you can trust from one that only looks right.

**A database** is, in Microsoft's words, *"a tool for collecting and organizing information"*. Inside, data lives in **tables**, which look a lot like a spreadsheet:

| Word | Plain meaning | Also called |
|---|---|---|
| **Table** | One kind of thing: customers, or orders | |
| **Row** | One item: one customer | **record** |
| **Column** | One fact about every item: email, city | **field** |

**Keys: how a database tells items apart.** Two customers can both be called Sam Lee. A **primary key** is a column whose value is different for every row, so it identifies each one. Microsoft: *"a field or set of fields with values that are unique throughout a table"*, and Access *"ensures that every record has a value in the primary key field"*. Often it is a number the system gives out, such as \`CustomerID 1042\`. Microsoft's own guide warns against using names, phone numbers or email addresses as keys: names can repeat, and all three can change.

**Linking tables.** An orders table doesn't copy the customer's name and address into every order. It stores the customer's key. Microsoft: *"A foreign key, simply stated, is another table's primary key."*

**Customers table**

| CustomerID | Name | Email |
|---|---|---|
| 1042 | Sam Lee | sam@example.com |
| 1043 | Sam Lee | slee@example.net |

**Orders table**

| OrderID | CustomerID | Total |
|---|---|---|
| 5001 | 1042 | 120.00 |
| 5002 | 1043 | 80.00 |

Order 5002 points at customer 1043. Two Sam Lees, never mixed up, because each order points at a key, not a name. A database that keeps its information in several tables linked this way is called **relational**.

**In short:** tables hold rows (items) and columns (facts). A primary key tells rows apart; a foreign key links a row to another table. Names are not keys.`,
    },
    {
      id: 'spreadsheet-or-database',
      kind: 'read',
      title: 'Spreadsheet, database, backup',
      minutes: 6,
      body: `**Why first.** Most teams keep important lists in spreadsheets, and that works, until it quietly doesn't. Knowing where the edge is tells you when to ask for something sturdier, and when a "copy" isn't really a safe copy.

**Why a spreadsheet isn't a database.** Microsoft describes what happens to a growing list: *"As the list grows bigger, redundancies and inconsistencies begin to appear in the data"*. Redundancies are the same customer typed twice. Inconsistencies are two different phone numbers for one person.

| | Spreadsheet (Excel, Google Sheets) | Database |
|---|---|---|
| Best at | Analysing numbers, quick lists | Keeping shared data correct |
| Stops duplicate keys | No, unless you build checks | Yes, a primary key must be unique |
| Checks links between tables | No. Microsoft: Excel *"can't support referential integrity"* (every link pointing at a row that really exists) | Yes: an order can be required to point at a real customer |
| Size | Excel: 1,048,576 rows per sheet. Google Sheets: up to 20 million cells or 100 MB per file. | Depends on the system (Microsoft Access: up to 2 GB per file) |

Microsoft's own summary: *"Access is better for managing data ... Excel is generally better for analyzing data."* (Access is Microsoft's database app.) Microsoft also says that *"if you use Access to store your data and Excel to analyze it, you can gain the benefits of both programs"*: keep the data in a database, and **export** a copy (save it in another format) to a spreadsheet to analyse it.

**Backup is not sync.** The US National Institute of Standards and Technology (NIST) defines a **backup** as *"a copy of files and programs made to facilitate recovery if necessary"*. A synced folder (Tutorial 2) is not that on its own. Microsoft: if you *"delete a file or folder in your OneDrive folder"*, it is deleted *"on the OneDrive website and vice versa"*. The US Cybersecurity and Infrastructure Security Agency (CISA) suggests a **3-2-1** rule for important files:
- **3** copies: the original and 2 backups;
- **2** different kinds of storage;
- **1** copy kept somewhere else.

At work, ask IT who looks after backups. Your job is to know where the real data lives, and whether it is backed up.

**Want to go further?** The Data Analytics track on the Level Up Study Hub picks up from here: asking questions of data, cleaning it and checking the answers AI gives about it.

**In short:** spreadsheets are for analysing, databases are for keeping shared data correct, and only a separate copy is a backup.`,
    },
    {
      id: 'check-data',
      kind: 'quiz',
      title: 'Check: keys, tables and copies',
      minutes: 4,
      questions: [
        {
          q: 'Which column makes the best primary key for a customers table?',
          options: ['Customer name', 'Phone number', 'A customer number the system gives each new customer', 'City'],
          answer: 2,
          explain: 'A primary key must be unique and never empty. Names repeat, and phone numbers and emails change. Microsoft lists them as poor keys.',
        },
        {
          q: 'In an orders table, the column `CustomerID` holds the customer\'s primary key. What is it called there?',
          options: ['A foreign key', 'A primary key', 'A backup', 'A formula'],
          answer: 0,
          explain: 'A foreign key is another table\'s primary key: it links each order to exactly one customer.',
        },
        {
          q: 'Your team\'s client list is a spreadsheet that ten people edit. The same client now appears three times with different phone numbers. What is the underlying problem?',
          options: ['The spreadsheet is too short', 'Excel is out of date', 'The phone numbers are formatted wrong', 'Nothing stops duplicates: there is no unique key, so redundancies and inconsistencies build up'],
          answer: 3,
          explain: 'Microsoft describes exactly this: as a list grows, redundancies and inconsistencies appear. A database keeps each customer once under one key, and other tables point at that key, so there is one place to correct a phone number.',
        },
        {
          q: 'Your important files are in a OneDrive folder that syncs to your laptop. Are they backed up?',
          options: ['Yes, two copies always means a backup', 'Not by sync alone: a deletion or a damaged file is copied to the cloud too', 'Yes, as long as the laptop is on', 'Only on Mondays'],
          answer: 1,
          explain: 'Sync keeps copies the same, deletions included. A backup is a separate copy for recovery. OneDrive\'s recycle bin and version history help for a limited time, but ask IT what is really backed up.',
        },
        {
          q: 'In CISA\'s 3-2-1 rule, what is the "1"?',
          options: ['One password', 'One backup a year', 'One copy stored somewhere else, away from the others', 'One spreadsheet per team'],
          answer: 2,
          explain: '3 copies, on 2 kinds of storage, with 1 kept somewhere else, so one fire, theft or failure can\'t take them all.',
        },
      ],
    },
    {
      id: 'cards-data',
      kind: 'cards',
      title: 'Flashcards: data words',
      minutes: 4,
      body: 'Say the plain meaning before you flip the card.',
      cards: [
        { id: 'database', front: 'Database', back: 'A tool for collecting and organizing information, kept in tables. Built to keep shared data correct.', difficulty: 'easy', tags: ['data'] },
        { id: 'table-row-col', front: 'Table, row, column', back: 'A table holds one kind of thing. A row (record) is one item. A column (field) is one fact about every item.', difficulty: 'easy', tags: ['data'] },
        { id: 'primary-key', front: 'Primary key', back: 'A column whose value is unique for every row and never empty, such as a customer number. It tells rows apart.', difficulty: 'medium', tags: ['data'] },
        { id: 'foreign-key', front: 'Foreign key', back: 'Another table\'s primary key, stored to link a row to it: an order\'s CustomerID.', difficulty: 'medium', tags: ['data'] },
        { id: 'relational', front: 'Relational database', back: 'A database whose tables are linked by keys: each item is stored once, and other tables point to it by its key.', difficulty: 'medium', tags: ['data'] },
        { id: 'duplicates', front: 'Redundancy and inconsistency', back: 'The same item stored twice, and two versions that disagree. What a growing shared spreadsheet collects.', difficulty: 'hard', tags: ['data'] },
        { id: 'backup-vs-sync', front: 'Backup vs sync', back: 'A backup is a separate copy for recovery. Sync keeps copies identical, so it copies deletions and mistakes too.', difficulty: 'medium', tags: ['data', 'cloud'] },
        { id: 'three-two-one', front: '3-2-1 rule', back: '3 copies of important files, on 2 kinds of storage, with 1 kept somewhere else.', difficulty: 'easy', tags: ['data'] },
      ],
    },
    {
      id: 'numbers-dont-match-ticket',
      kind: 'scenario',
      title: 'Ticket: the numbers don\'t match',
      minutes: 6,
      body: 'Work the ticket one decision at a time, the way you would really work it.',
      ticket: '**From:** Kim, Sales\n\n"My customer spreadsheet says 212 customers. The billing system says 198. My manager needs one number by Friday. Which one is wrong?"',
      start: 'first',
      nodes: {
        first: {
          text: 'You work it as a ticket (a written request for help): find the root cause, the thing that really made the numbers differ. What do you do first?',
          choices: [
            { label: 'Report the average, 205', explain: 'An average of two numbers that disagree is a third number nobody can explain. Find out why they differ.' },
            { label: 'Ask where each number comes from, and how each list is kept', to: 'sources', explain: 'Two numbers for one thing almost always come from two ways of storing it.' },
            { label: 'Tell billing their system is wrong', explain: 'Nothing points at billing yet. Look at how both lists are built first.' },
          ],
        },
        sources: {
          text: 'The billing system is a database: every customer has a **CustomerID**. Kim\'s spreadsheet is shared by the sales team, who add customers by typing them in. It has columns for name, email and phone, but no ID. What do you suspect?',
          choices: [
            { label: 'Duplicates in the spreadsheet: nothing stops the same customer being typed twice', to: 'look', explain: 'No unique key means nothing stops a second row for the same customer.' },
            { label: 'The spreadsheet has too many rows for Excel', explain: 'Excel holds over a million rows per sheet. 212 is nowhere near the limit.' },
          ],
        },
        look: {
          text: 'You sort the spreadsheet by email. *dana.ruiz@example.com* appears three times: "Dana Ruiz", "Dana Ruis" and "D. Ruiz". Sorting by name, you also see two rows for **Sam Lee**, with different emails. How do you remove the duplicates?',
          choices: [
            { label: 'Keep one row per name', to: 'merged' },
            { label: 'Match each row to billing\'s CustomerID by email, then keep one row per ID', to: 'matched', explain: 'The billing database already tells customers apart for certain. Use its key, not the name.' },
          ],
        },
        merged: {
          text: 'The two Sam Lees were two different customers, at two different companies. Keeping one row per name deleted one of them, and the three Dana rows, all spelled differently, are still there. Now the spreadsheet is wrong in a new way. Names are not keys.',
          end: 'retry',
        },
        matched: {
          text: 'Most rows match a billing email. Three don\'t: Kim checks those by hand and finds which customer each one is. Every row now has a CustomerID, and after keeping one row per ID the spreadsheet has 198 customers, the same as billing. How do you stop it happening again?',
          choices: [
            { label: 'Keep the CustomerID column, filled from billing once billing has set each customer up, or use a weekly export from billing instead of a typed list', to: 'fixed', explain: 'The same ID twice is easy to spot; two spellings of a name are not. And the two lists can be compared any time.' },
            { label: 'Ask everyone to be more careful when typing', explain: 'Careful people still type "Dana Ruis" now and then. The same ID twice is easy to spot; two spellings of a name are not.' },
          ],
        },
        fixed: {
          text: 'Kim reports 198 customers, and can show why. **Root cause:** the shared spreadsheet had no unique key, so the same customer was typed in more than once. **Fix:** matched every row to billing\'s CustomerID, kept one row per ID, and kept the ID column for the future.',
          end: true,
        },
      },
    },
    dataAndDatabasesAi,
    {
      id: 'build-trace-a-number',
      kind: 'build',
      title: 'Build it: where does your team\'s number come from?',
      minutes: 15,
      body: `Pick one number your team reports often: customers, open tickets, monthly sales, hours. Then trace it back. You only need to look and ask; nothing is changed.

1. **Where is it shown?** A report, a dashboard (a page of live charts), a slide, an email?
2. **Where does that come from?** A spreadsheet, an app (which one?), an export from a system? Keep asking "and where does that come from?" until you reach the place the data is first typed in.
3. **Is there a key?** In that first place, is there a column with a unique ID for every row: often a number column called ID, where no two rows share a value? Or only names and emails?
4. **Is it backed up, or only synced?** If it's a file, where does it live (Tutorial 2)? If it's an app, ask IT whether it is backed up and how you would get yesterday's data back.

**In your Troubleshooting notes,** draw the chain in one line, for example: *dashboard ← weekly export ← billing database (CustomerID)*. Mark the first place the data is typed in, whether it has a key, and what you learned about backups.`,
      checklist: [
        'I picked one number my team reports',
        'I traced it back to where the data is first typed in',
        'I checked whether that place has a unique key',
        'I found out whether it is backed up, or wrote down who to ask',
      ],
    },
  ],
};

export default dataAndDatabases;
