<div align="center">

# ✧ H I V E ✧

### Stay a little longer.

<br>

[![Launch Hive](https://img.shields.io/badge/▶%20%20LAUNCH%20LIVE%20DEMO%20%20↗-EFC5A4?style=for-the-badge&logo=railway&logoColor=292526)](https://hive-production-d1da5d58.up.railway.app/)

### [✦ Experience Hive Live ✦](https://hive-production-d1da5d58.up.railway.app/)

<br>

![Node.js](https://img.shields.io/badge/Node.js-292526?style=for-the-badge&logo=nodedotjs&logoColor=EFC5A4)
![Express](https://img.shields.io/badge/Express-58445F?style=for-the-badge&logo=express&logoColor=white)
![Socket.IO](https://img.shields.io/badge/Socket.IO-865768?style=for-the-badge&logo=socketdotio&logoColor=white)
![SQLite](https://img.shields.io/badge/SQLite-8A7C9D?style=for-the-badge&logo=sqlite&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-292526?style=for-the-badge&logo=javascript&logoColor=EFC5A4)
![Railway](https://img.shields.io/badge/Railway-58445F?style=for-the-badge&logo=railway&logoColor=white)

<br>

[Overview](#overview) •
[Features](#features) •
[Architecture](#architecture) •
[Security](#security) •
[Installation](#installation) •
[Technical Decisions](#technical-decisions)

</div>

---

## Overview

**What happens when a user disconnects unexpectedly, opens multiple tabs, or tries to access a private conversation without permission?**

Hive explores these real-world backend challenges through an event-driven, real-time messaging application.

Built with Node.js, Express, Socket.IO and SQLite, Hive handles concurrent connections, authenticated sessions, room-level authorization, persistent conversations and live user presence.

The project focuses on understanding the engineering behind a messaging platform while keeping the codebase modular and maintainable.

> [!TIP]
> **Want to experience real-time messaging?**
>
> [Open Hive](https://hive-production-d1da5d58.up.railway.app/) in a regular browser window and an incognito window. Create two different accounts and start a conversation.

---

## Features

| | Feature | Description |
|:---:|---|---|
| 🔐 | **Authentication** | Account registration, login, logout and password hashing |
| 🌐 | **Public Rooms** | Create and join conversations accessible to registered users |
| 🔒 | **Private Rooms** | Owner-controlled membership and restricted access |
| 💬 | **Direct Messaging** | Personal one-to-one conversations |
| 🟢 | **Live Presence** | Real-time online and offline status |
| 🕒 | **Last Seen** | Track when users last disconnected |
| ✍️ | **Typing Indicators** | See when another participant is typing |
| 🔔 | **Unread Messages** | Track unread direct messages |
| 💾 | **Persistent History** | Store conversations across server restarts |
| 🛡️ | **Rate Limiting** | Restrict excessive messaging and authentication attempts |
| 🌙 | **Theme Switching** | Persistent light and dark mode preferences |
| 📱 | **Responsive Design** | Desktop and mobile-friendly interface |

---

## Design Palette

<div align="center">

**Dark Mode**

![Charcoal](https://img.shields.io/badge/Charcoal-171516?style=for-the-badge)
![Dryad Bark](https://img.shields.io/badge/Dryad%20Bark-292526?style=for-the-badge)
![Plum](https://img.shields.io/badge/Plum-58445F?style=for-the-badge)
![Mauve](https://img.shields.io/badge/Mauve-865768?style=for-the-badge)

**Light Mode**

![Lavender](https://img.shields.io/badge/Lavender-C6B4D7?style=for-the-badge)
![Rosewood](https://img.shields.io/badge/Rosewood-CA9FA0?style=for-the-badge)
![Peach](https://img.shields.io/badge/Peach-EFC5A4?style=for-the-badge)
![Pearl](https://img.shields.io/badge/Pearl-F6EFEA?style=for-the-badge)

</div>

---

## Architecture

```mermaid
flowchart TD
    A[Browser Client] --> B[Express HTTP Server]
    A <-->|Real-time Events| C[Socket.IO Server]

    B --> D[Authentication]
    B --> E[Static Frontend]

    C --> F[Session Validation]
    F --> G[Event Handlers]

    G --> H[Room Authorization]
    G --> I[Presence Tracking]
    G --> J[Message Handling]

    D --> K[(SQLite Database)]
    H --> K
    J --> K

    style A fill:#EFC5A4,color:#171516,stroke:#EFC5A4
    style B fill:#58445F,color:#FFFFFF,stroke:#C6B4D7
    style C fill:#865768,color:#FFFFFF,stroke:#CA9FA0
    style D fill:#292526,color:#F6EFEA,stroke:#865768
    style E fill:#292526,color:#F6EFEA,stroke:#865768
    style F fill:#292526,color:#F6EFEA,stroke:#865768
    style G fill:#58445F,color:#FFFFFF,stroke:#C6B4D7
    style H fill:#292526,color:#F6EFEA,stroke:#865768
    style I fill:#292526,color:#F6EFEA,stroke:#865768
    style J fill:#292526,color:#F6EFEA,stroke:#865768
    style K fill:#C6B4D7,color:#171516,stroke:#C6B4D7
```

### Technology Stack

| Layer | Technology | Purpose |
|---|---|---|
| Frontend | HTML5, CSS3, JavaScript | Responsive user interface |
| Backend | Node.js | Server-side runtime |
| Framework | Express.js | HTTP routing and middleware |
| Real-time communication | Socket.IO | Bidirectional communication |
| Database | SQLite | Persistent relational storage |
| Authentication | Node.js Crypto | Password hashing and session generation |
| Testing | Node.js Test Runner | Automated unit testing |
| Deployment | Railway | Application hosting and persistent storage |

---

## How Real-Time Messaging Works

```mermaid
sequenceDiagram
    participant A as Sender
    participant S as Hive Server
    participant D as SQLite
    participant B as Recipient

    A->>S: Send message
    S->>S: Validate session and conversation
    S->>S: Check message and rate limits

    alt Valid message
        S->>D: Store message
        D-->>S: Confirm storage
        S-->>B: Deliver message if viewing chat
        S-->>A: Acknowledge success
    else Invalid request
        S-->>A: Return error
    end
```

The server remains responsible for determining who can send, receive and access messages. The client handles presentation and user interaction.

---

## Security

Security considerations are incorporated throughout the authentication, communication and storage layers.

| Mechanism | Implementation |
|---|---|
| Password hashing | Scrypt with randomly generated salts |
| Session management | Cryptographically random session tokens |
| Cookie protection | HttpOnly, SameSite and Secure in HTTPS deployment |
| Authentication limits | Restricted login and registration attempts |
| Authorization | Server-side private room membership checks |
| SQL injection prevention | Parameterized SQL queries |
| XSS prevention | Safe DOM rendering using `textContent` |
| Origin validation | Explicit allowed browser origins |
| Message validation | Server-side type and length checks |
| Spam protection | Per-connection sliding-window rate limits |
| Payload protection | Maximum incoming Socket.IO payload size |
| Browser security | Content Security Policy and security headers |

### Validation Rules

| Field | Constraint |
|---|---|
| Username | 2–20 characters |
| Password | 12–128 characters |
| Room name | 1–30 characters |
| Message | 1–500 characters |
| Message rate | 5 messages per 3 seconds per connection |
| Rooms per account | Maximum 20 created rooms |
| Session lifetime | 12 hours |
| Stored history | Latest 200 messages per conversation |
| Loaded history | Latest 50 messages |

> [!IMPORTANT]
> Hive is a portfolio and learning project. Messages are stored in SQLite without end-to-end encryption. Avoid sharing confidential information through the public demo.

---

## Technical Decisions

<details>
<summary><strong>01 — How does Hive handle multiple browser tabs?</strong></summary>

<br>

A single user can establish multiple simultaneous socket connections.

Hive maintains a connection count for each account.

- Opening another tab increases the connection count.
- Closing a tab decreases the count.
- A user becomes offline when their final connection disconnects.
- The last-seen timestamp is updated accordingly.

This prevents incorrect offline notifications when users switch between tabs.

</details>

<details>
<summary><strong>02 — How are private conversations protected?</strong></summary>

<br>

Private room permissions are enforced on the server.

Before opening a conversation, the server verifies that the authenticated user is either the room owner or an authorized member.

Knowing a private room's name is insufficient to access its messages.

</details>

<details>
<summary><strong>03 — How are direct messages organized?</strong></summary>

<br>

Hive creates a consistent conversation identifier by sorting the two participants' usernames.

Both users access the same conversation regardless of who initiates the chat.

The server derives the sender's identity from the authenticated session.

</details>

<details>
<summary><strong>04 — Why SQLite?</strong></summary>

<br>

SQLite provides relational persistence with minimal infrastructure and configuration.

It supports the project's requirements for:

- User accounts
- Room ownership
- Membership relationships
- Message history
- Unread message tracking
- Last-seen timestamps

Its lightweight architecture makes it suitable for this single-instance application.

</details>

<details>
<summary><strong>05 — How does Hive prevent message spam?</strong></summary>

<br>

A sliding-window rate limiter tracks recent events for each connection.

Each connection can send a maximum of five messages within three seconds.

Additional limits apply to room creation, invitations, conversation switching and typing events.

The message budget remains active when switching between rooms.

</details>

<details>
<summary><strong>06 — What happens when the server restarts?</strong></summary>

<br>

SQLite preserves accounts, memberships, conversations and last-seen timestamps when stored on persistent storage.

Active socket connections and in-memory authentication sessions are cleared. Users must sign in again.

</details>

---

## Database Design

```mermaid
erDiagram
    USERS ||--o{ ROOMS : creates
    USERS ||--o{ MEMBERS : joins
    ROOMS ||--o{ MEMBERS : contains
    USERS ||--o{ MESSAGES : sends

    USERS {
        TEXT name PK
        TEXT salt
        TEXT hash
        INTEGER seen
    }

    ROOMS {
        TEXT name PK
        TEXT owner FK
        INTEGER private
    }

    MEMBERS {
        TEXT room PK,FK
        TEXT name PK,FK
    }

    MESSAGES {
        INTEGER id PK
        TEXT channel
        TEXT sender FK
        TEXT body
        INTEGER at
        INTEGER unread
    }
```

---

## Installation

### Prerequisites

- Node.js v22.17.0 or newer
- npm
- Git

### 1. Clone the repository

```bash
git clone https://github.com/Mahira-Khan06/Hive.git
```

### 2. Navigate to the project

```bash
cd Hive
```

### 3. Install dependencies

```bash
npm ci
```

### 4. Start the application

```bash
npm start
```

### 5. Open in your browser

[http://localhost:3000](http://localhost:3000)

No separate database installation is required.

### Available Scripts

| Command | Purpose |
|---|---|
| `npm start` | Start the application |
| `npm run dev` | Development mode with automatic restart |
| `npm test` | Execute automated tests |
| `npm audit` | Check dependencies for known vulnerabilities |

---

## Concepts Explored

- Event-driven backend architecture
- Real-time bidirectional communication
- Stateful authentication and session lifecycle
- Authentication versus authorization
- Concurrent socket connection management
- Relational database design
- Server-side input validation
- Sliding-window rate limiting
- Persistent data management
- Defensive programming
- Cloud deployment

---

<div align="center">

### ✧ Stay a little longer. ✧

[![Open Hive](https://img.shields.io/badge/Launch%20Hive%20↗-EFC5A4?style=for-the-badge&logo=railway&logoColor=292526)](https://hive-production-d1da5d58.up.railway.app/)

<br>

**Designed & Developed by Mahira Khan**

[![GitHub](https://img.shields.io/badge/Mahira--Khan06-292526?style=for-the-badge&logo=github&logoColor=C6B4D7)](https://github.com/Mahira-Khan06)

*Built with curiosity, powered by real-time communication.*

</div>