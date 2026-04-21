# Real-Time SignalR Dashboard

This project is a comprehensive real-time dashboard application demonstrating advanced SignalR concepts. It was built using ASP.NET Core 10 for the backend and Angular 20 with PrimeNG for the frontend. 

The application successfully demonstrates the ability to target different scopes of clients (All, User, Group) through various real-time communication features.

## 🚀 Tech Stack
*   **Backend:** ASP.NET Core 10, C#, SignalR
*   **Frontend:** Angular 20, TypeScript, PrimeNG
---

## ✨ Features Implemented

The application strictly adheres to the assigned technical requirements:

1.  **Global Notifications (`Clients.All`)**
    *   **Requirement:** Real-time notifications sent from the server to the client.
    *   **Implementation:** A broadcast panel that sends system-wide announcements to every connected client instantly. Displayed using PrimeNG Toast notifications.

2.  **Private Messaging (`Clients.User`)**
    *   **Requirement:** One-to-one real-time chat between two users.
    *   **Implementation:** A dedicated panel to send private, encrypted messages to a specific `userId`. Powered by a custom `IUserIdProvider` that maps query string identifiers to SignalR connections without requiring a full authentication system.

3.  **Group Rooms (`Clients.Group`)**
    *   **Requirement:** Real-time chat inside a group/channel/room.
    *   **Implementation:** Users can join specific named rooms (e.g., "general", "dev"). Messages sent here are only broadcasted to clients who have explicitly joined the group.

4.  **Live Support Chat (`Clients.Group("support")`)**
    *   **Requirement:** A help/support feature where the user can communicate with support in real time.
    *   **Implementation:** A floating action button that toggles a support chat overlay. Clicking it automatically joins the user to the "support" SignalR group.

5.  **Smart Disconnection Handling (Bonus/UX)**
    *   The server tracks user room memberships. If a user abruptly closes their browser, the server automatically broadcasts a "Disconnect" event to their active rooms.
    *   **UI Polish:** "Join" messages appear in Green, while "Leave/Disconnect" messages appear in Red.

---

## ⚙️ How to Run Locally

### 1. Start the Backend Server
Open a terminal in the root directory and run:
```bash
cd server/SignalR-Server/SignalR-Server
dotnet run
```
*Note: The server is configured to run on HTTP port `5050` to avoid local SSL certificate trust issues when testing via GitHub clones.*

### 2. Start the Angular Client
Open a second terminal in the root directory and run:
```bash
cd client/SignalR-Client
npm install
npm start
```
Navigate to `http://localhost:4200` in your browser. Open multiple tabs to test the real-time features!

