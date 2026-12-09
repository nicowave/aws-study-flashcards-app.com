// Tutorial 3: networks. How a computer reaches a website (Wi-Fi, router, IP address,
// DHCP, DNS), how to narrow down "the internet is down", a ticket where the Wi-Fi works
// but no website opens (a hand-typed DNS server), then the learner reads their own IP
// configuration on Windows 11 or a Mac.
//
// Facts read on 2026-12-08 (re-read them when editing this tutorial):
// - learn.microsoft.com, ipconfig: "Displays all current TCP/IP network configuration
//   values and refreshes Dynamic Host Configuration Protocol (DHCP) and Domain Name System
//   (DNS) settings. Used without parameters, ipconfig displays ... IPv4 and IPv6
//   addresses, subnet mask, and default gateway for all adapters."
// - learn.microsoft.com, ping: "If pinging the IP address is successful, but pinging the
//   computer name isn't, you might have a name resolution problem."
// - support.microsoft.com, "Essential network settings and tasks in Windows": Network &
//   internet > Properties near the connected network; "IPv4 address"; "DHCP automatically
//   assigns Internet Protocol (IP) addresses to the devices on your network"; "When you
//   select Automatic (DHCP), the IP address settings and DNS server address setting are set
//   automatically"; manual "Preferred DNS" and "Alternate DNS".
// - support.microsoft.com, "Fix Wi-Fi connection issues in Windows": the Network and
//   Internet troubleshooter in the Get Help app; type ipconfig and find "Default gateway";
//   network reset "should be the last step you try".
// - support.microsoft.com, "Firewall and network protection in the Windows Security app":
//   "Turning off Windows Firewall could make your device more vulnerable to unauthorized
//   access. If there's an app you need to use that's being blocked, you can allow it
//   through the firewall, instead of turning the firewall off."
// - learn.microsoft.com, APIPA: a Windows computer "can assign itself an ... IP address in
//   the event that a DHCP server is not available"; 169.254.0.0-169.254.255.255; "the
//   computer cannot communicate with computers on other subnets". RFC 3927: 169.254/16.
// - RFC 1918: private blocks 10/8, 172.16/12, 192.168/16.
// - support.apple.com/en-us/102766: "devices need a DNS (Domain Name System) server to
//   translate domain names (such as apple.com) into IP addresses".
// - support.apple.com/guide/mac-help, "Wi-Fi settings on Mac" (mh11935, macOS 27 guide):
//   System Settings > Wi-Fi > Details shows "IP address" and "Router"; "Change DNS settings
//   on Mac" (mh14127): Network > a network service > Details > DNS.
// - support.apple.com/en-us/101588: restarting renews the internet address, "known as
//   renewing the DHCP lease"; Option-click Wi-Fi > Open Wireless Diagnostics.
// - RFC 5737 (192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24) and IANA's example domains:
//   the public addresses and names the lesson's examples use; laptops get RFC 1918
//   private addresses (192.168.1.x), as they would in an office.
// - support.microsoft.com, Fix Wi-Fi, "Check your DNS server": ipconfig /all | findstr /c:"DNS Servers",
//   then ping the DNS server's address. The ping reference's message: "Ping request could not
//   find host".
// - learn.microsoft.com, "Guidance for troubleshooting DHCP" (search excerpt): DHCP hands out
//   "IP address, Subnet mask, Default gateway, ... DNS server addresses"; RFC 2131 lists routers.
// Re-checked by an independent reviewer the same day. Not verified, so not in the lesson:
// that Windows Firewall blocks ping by default; ifconfig on a Mac; whether macOS greys out
// automatic DNS servers.
//
// The "check the AI" step (an AI's network fix says to turn the firewall off) is in checkTheAi.js.

import { networksAi } from './checkTheAi';

const networks = {
  slug: 'networks',
  number: 3,
  title: 'Networks: Wi-Fi, IP addresses, DNS, and "the internet is down"',
  situation: 'Leo from Sales says the internet is down. His colleagues are online, his Wi-Fi icon says connected, and still no website opens. "The internet" is a chain of several links, and the chain breaks at one of them. Knowing the links, you can find which one in a few minutes, without restarting the whole office.',
  level: 'Beginner',
  hours: 1,
  skills: ['IP address', 'router', 'DHCP', 'DNS', 'narrowing down a network problem'],
  overview: 'Follow the chain from your computer to a website (Wi-Fi, router, IP address, DNS), learn the questions that find the broken link, work a "connected but nothing loads" ticket, then read your own network settings.',
  steps: [
    {
      id: 'the-chain',
      kind: 'read',
      title: 'From your laptop to a website: the chain',
      minutes: 7,
      body: `**Why first.** "The internet is down" can mean a dozen different things, from a cable to a setting on one laptop. If you know the links in the chain, you can test them one at a time instead of guessing, or restarting things that work.

Think of sending a letter:

| Link | Plain meaning | Like |
|---|---|---|
| **Wi-Fi or a cable** | How your computer joins the local **network** (the computers connected together in your office or home) | Walking to the mailroom |
| **IP address** | The number that identifies your computer on the network, such as \`192.168.1.47\` | Your street address |
| **Router** | The box that connects your network to the outside world. Your computer calls it the **default gateway**. | The mailroom that sends letters out |
| **Internet provider** | The company that connects the router to the internet | The postal service |
| **DNS** | Turns a name such as \`example.com\` into the website's IP address | Your contacts app: you tap a name, it dials the number |

**Who gives you an address?** You don't type it. **DHCP** does it for you. Microsoft: *"DHCP automatically assigns Internet Protocol (IP) addresses to the devices on your network."* The same answer usually tells your computer which router and which DNS server to use.

**Two kinds of address to recognize.**
- **Private addresses** start with \`10.\`, \`192.168.\` or \`172.16.\` to \`172.31.\`. They are reserved for networks inside homes and offices, so your laptop's address only means something inside your network. That's normal.
- An address that starts with **\`169.254.\`** means your computer asked for an address and nobody answered. Microsoft says a Windows computer then *"can assign itself"* one in that range, but it *"cannot communicate with computers on other subnets"* (other parts of the network). In practice: no internet.

**DNS, the link people forget.** Apple puts it simply: devices need a DNS server *"to translate domain names (such as apple.com) into IP addresses"*. If DNS fails, the Wi-Fi icon looks fine, but every website "can't be found", because your computer can't look up where it lives.

**In short:** Wi-Fi joins the network, DHCP gives you an address, the router takes you out, and DNS turns names into addresses. "The internet is down" means one of those links broke.`,
    },
    {
      id: 'narrow-it-down',
      kind: 'read',
      title: 'Narrow it down before you fix anything',
      minutes: 6,
      body: `**Why first.** Two tempting reactions, restarting the router and turning protection off, can cause new problems. Restarting an office router cuts everyone off. Turning off protection opens a door. A few questions find the broken link first.

**Ask, in this order:**
1. **Just you, or everyone?** If colleagues are fine, the network and the provider are fine. Look at your own computer.
2. **One website, or all of them?** One site down is that site's problem. All sites down is yours.
3. **What does your computer say?** Connected to Wi-Fi? Which IP address? A \`169.254.\` address means DHCP didn't answer.
4. **Names or numbers?** Microsoft's guide to the \`ping\` command (a tool that checks whether another computer answers) says: *"If pinging the IP address is successful, but pinging the computer name isn't, you might have a name resolution problem."* Name resolution is DNS.
5. **What changed?** A new app, a VPN (a private connection to your company's network from outside it), a setting someone "optimized".

**Use the built-in helpers.** Windows has a **Network and Internet troubleshooter** in the **Get Help** app, which Microsoft suggests running first. On a Mac, hold \`Option\` while you click the Wi-Fi icon and choose **Open Wireless Diagnostics**. Apple also notes that restarting your Mac renews its internet address, called *"renewing the DHCP lease"* (asking DHCP for the address again).

**Two things not to do.**
- **Don't turn off the firewall** (the program that blocks unwanted connections). Microsoft warns that turning off Windows Firewall *"could make your device more vulnerable to unauthorized access"*. If an app is blocked, it can be allowed through instead.
- **Don't start with a network reset.** It removes and reinstalls your network connections and their settings, and VPN software may need setting up again. Microsoft's own list says it *"should be the last step you try"*.

**In short:** you or everyone, one site or all, what address, names or numbers, what changed. Then fix the one link that broke.`,
    },
    {
      id: 'check-networks',
      kind: 'quiz',
      title: 'Check: which link is broken?',
      minutes: 4,
      questions: [
        {
          q: 'Your laptop\'s IP address starts with `169.254.`. What does that tell you?',
          options: ['Everything is normal', 'The website is down', 'It asked for an address and DHCP didn\'t answer, so it can\'t reach the internet', 'DNS is working perfectly'],
          answer: 2,
          explain: 'A 169.254 address is one a computer gives itself when no DHCP server answers. It can only reach some devices on the same local network, not the internet.',
        },
        {
          q: 'Everyone in the office is online except you. What can you rule out first?',
          options: ['The office\'s internet provider', 'Your Wi-Fi settings', 'Your DNS settings', 'Your network cable'],
          answer: 0,
          explain: 'If colleagues on the same network are online, the provider and the office router are working. Your own Wi-Fi, DNS settings and cable are still suspects.',
        },
        {
          q: 'Pinging a website\'s IP address works, but pinging its name fails. Which link is broken?',
          options: ['Wi-Fi', 'The router', 'The website', 'DNS (name resolution)'],
          answer: 3,
          explain: 'Microsoft\'s ping guide says this points to a name resolution (DNS) problem: the lookup from name to number is failing.',
        },
        {
          q: 'An app can\'t connect, and a colleague says "just turn the firewall off". What is the safer move?',
          options: ['Turn it off for the day', 'Allow that one app through the firewall, or ask IT to', 'Uninstall the firewall', 'Restart the router'],
          answer: 1,
          explain: 'Microsoft recommends allowing a blocked app through the firewall instead of turning it off. Turning it off leaves the device open to unwanted connections.',
        },
        {
          q: 'What does DNS do?',
          options: ['Gives your computer an IP address', 'Encrypts your Wi-Fi', 'Turns names like example.com into IP addresses', 'Speeds up downloads'],
          answer: 2,
          explain: 'DNS is the internet\'s contacts app. Giving out addresses is DHCP\'s job.',
        },
      ],
    },
    {
      id: 'cards-networks',
      kind: 'cards',
      title: 'Flashcards: network words',
      minutes: 4,
      body: 'Say the plain meaning before you flip the card.',
      cards: [
        { id: 'ip', front: 'IP address', back: 'The number that identifies a device on a network, such as `192.168.1.47`. Like a street address.', difficulty: 'easy', tags: ['network'] },
        { id: 'router', front: 'Router (default gateway)', back: 'The box that connects your local network to the internet. Your computer sends everything for outside through it.', difficulty: 'easy', tags: ['network'] },
        { id: 'dhcp', front: 'DHCP', back: 'Gives each device an IP address automatically, plus which router and DNS server to use.', difficulty: 'medium', tags: ['network'] },
        { id: 'dns', front: 'DNS', back: 'Turns names like `example.com` into IP addresses. If it fails, Wi-Fi looks fine but no website can be found.', difficulty: 'easy', tags: ['network'] },
        { id: 'private', front: 'Private IP address', back: 'An address starting with 10., 192.168. or 172.16.–172.31. Only meaningful inside a home or office network. Normal.', difficulty: 'medium', tags: ['network'] },
        { id: 'apipa', front: 'A 169.254.x.x address', back: 'Your computer gave itself an address because DHCP didn\'t answer. No internet until it gets a real one.', difficulty: 'hard', tags: ['network', 'troubleshooting'] },
        { id: 'firewall', front: 'Firewall', back: 'A program that blocks unwanted network connections. Allow a blocked app through it; don\'t turn it off.', difficulty: 'easy', tags: ['security'] },
        { id: 'ping', front: 'ping', back: 'A command that checks whether another computer answers. Works by number but not by name? A DNS problem.', difficulty: 'medium', tags: ['troubleshooting'] },
      ],
    },
    {
      id: 'no-websites-ticket',
      kind: 'scenario',
      title: 'Ticket: connected, but nothing loads',
      minutes: 7,
      body: 'A ticket is a problem told one decision at a time, the way you would really work it.',
      ticket: '**From:** Leo, Sales\n\n"The internet is down! My Wi-Fi says connected but no website opens. It says the site can\'t be found. I have a client call at 11."',
      start: 'first',
      nodes: {
        first: {
          text: 'You work it as a ticket (a written request for help): find the root cause, the thing that really broke. Leo sits in the open-plan office on a Windows 11 laptop. What do you do first?',
          choices: [
            { label: 'Restart the office router', to: 'router-restarted' },
            { label: 'Ask whether colleagues around him can open websites', to: 'only-leo', explain: 'Just him or everyone is the question that halves the search.' },
            { label: 'Turn off the laptop\'s firewall to see if that helps', explain: 'Microsoft warns that turning off the firewall makes the device more vulnerable, and nothing points at it: the error says the site "can\'t be found", not "blocked". Narrow it down first.' },
          ],
        },
        'router-restarted': {
          text: 'The whole office loses its connection for several minutes, two video calls drop, and when it comes back Leo still can\'t open any website. Restarting shared equipment before narrowing it down hurt everyone and fixed nothing.',
          end: 'retry',
        },
        'only-leo': {
          text: 'Everyone around Leo is online. So the office network and the internet provider are fine. What do you check on his laptop?',
          choices: [
            { label: 'Its IP address, in Settings ► Network & internet ► Properties', to: 'address', explain: 'The address tells you whether DHCP answered: a 169.254 address would mean it didn\'t.' },
            { label: 'Run a network reset straight away', explain: 'Microsoft says a network reset should be the last step you try: it removes and reinstalls every network connection. You haven\'t found the broken link yet.' },
          ],
        },
        address: {
          text: 'The IPv4 address (the usual kind of IP address: four numbers separated by dots) is `192.168.1.47`, a normal private address, not 169.254. So Wi-Fi and DHCP worked.\n\nWhich test tells you the most next?',
          choices: [
            { label: 'Try a website by name with `ping example.com`', to: 'ping', explain: 'If the name can\'t even be looked up, the problem is DNS, not the website.' },
            { label: 'Replace the laptop\'s Wi-Fi card (the part inside that does Wi-Fi)', explain: 'The laptop is connected and has a proper address, so the Wi-Fi card is doing its job.' },
          ],
        },
        ping: {
          text: 'Windows answers: *Ping request could not find host example.com.* The name can\'t be looked up, so this points to a name resolution (DNS) problem, on Leo\'s laptop only. What do you look at?',
          choices: [
            { label: 'Which DNS server his laptop uses, as Microsoft\'s Fix Wi-Fi guide suggests', to: 'dns', explain: 'Colleagues get their DNS server automatically and they\'re fine. Leo\'s laptop is the odd one out.' },
            { label: 'Tell Leo the website is down', explain: 'Every website fails for him, and they work for everyone else. It isn\'t the websites.' },
          ],
        },
        dns: {
          text: '`ipconfig /all` lists **DNS Servers: 203.0.113.53**, and `ping 203.0.113.53` gets no reply. In his Wi-Fi settings, DNS is set to **Manual**. Leo remembers: "Last week I followed a tip online to make the internet faster." What now?',
          choices: [
            { label: 'Set DNS back to Automatic (DHCP), then open a website', to: 'fixed', explain: 'Microsoft: with Automatic (DHCP), the DNS server address is set automatically, like everyone else\'s.' },
            { label: 'Leave it, and look up each website\'s number for Leo on another computer', explain: 'That is a workaround nobody can live with. Undo the change that broke it.' },
          ],
        },
        fixed: {
          text: 'Websites load straight away. Leo makes his 11:00 call. **Root cause:** a DNS server typed in by hand from an online tip, which stopped answering. **Fix:** DNS back to Automatic (DHCP). You note it in the ticket, and Leo learns to check with IT before changing network settings.',
          end: true,
        },
      },
    },
    networksAi,
    {
      id: 'build-read-your-network',
      kind: 'build',
      title: 'Build it: read your own network settings',
      minutes: 15,
      body: `Look at the real thing. These steps only **look**: don't change any setting. They follow Microsoft's and Apple's help pages, read on 8 December 2026. On a work computer, your company may block some of them: if one won't open, note it and move on.

**On Windows 11**

1. **Settings:** open **Settings ► Network & internet** and select **Properties** near the network you're connected to. (For Wi-Fi: select **Wi-Fi**, then your network.) Find your **IPv4 address**.
2. **The command:** search for **Command Prompt** (a window where you type commands) and open it. Type \`ipconfig\` and press \`Enter\`. It lists several connections: look under the one for your Wi-Fi (or Ethernet, if you use a cable). Find your **IPv4 address** and the **default gateway** (your router).
3. **The helper:** open the **Get Help** app and search for *network* to find the **Network and Internet troubleshooter**. You don't need to run it if all is well; just know where it is.

**On a Mac**

1. **Address and router:** choose **Apple menu ► System Settings**, click **Wi-Fi**, then **Details** next to your network. Find **IP address** and **Router**.
2. **DNS:** in **System Settings ► Network**, click your connection, click **Details**, then **DNS**. Note the DNS servers listed. If you're not sure they should be there, ask IT.
3. **The helper:** hold \`Option\` and click the Wi-Fi icon in the menu bar or Control Center. Find **Open Wireless Diagnostics**, then close the menu without running it.

**Then read what you found.** Does your address start with \`10.\`, \`192.168.\` or \`172.16.\`–\`172.31.\`? That's a normal private address. With \`169.254.\`, your computer didn't get an address: that's worth a ticket.

**In your Troubleshooting notes,** write your IP address, your router's address and your DNS server. Next time "the internet is down", compare.`,
      checklist: [
        'I found my computer\'s IP address',
        'I found my router (default gateway) address',
        'I wrote down which DNS server my computer uses',
        'I know where my computer\'s network troubleshooter is',
      ],
    },
  ],
};

export default networks;
