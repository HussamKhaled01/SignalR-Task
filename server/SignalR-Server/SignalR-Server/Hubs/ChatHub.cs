using Microsoft.AspNetCore.SignalR;
using System.Collections.Concurrent;

namespace SignalR_Server.Hubs
{
    // Core SignalR Hub managing real-time communications including notifications, private messaging, and group chats.
    public class ChatHub : Hub
    {
        // Tracks active rooms per connection to facilitate automatic cleanup on sudden disconnects.
        private static readonly ConcurrentDictionary<string, List<string>> _userRooms = new();

        // Broadcasts a system-wide notification to all connected clients.
        public async Task SendNotification(string message)
        {
            await Clients.All.SendAsync("ReceiveNotification", message);
        }

        // Routes a private message between two specific users using their custom identifiers.
        public async Task SendPrivateMessage(string senderUserId, string targetUserId, string message)
        {
            await Clients.User(targetUserId).SendAsync("ReceivePrivateMessage", senderUserId, message, "message");
            await Clients.User(senderUserId).SendAsync("ReceivePrivateMessage", senderUserId, message, "message");
        }

        // Subscribes a user to a specific room and broadcasts their arrival.
        public async Task JoinRoom(string roomName, string userId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, roomName);
            
            _userRooms.AddOrUpdate(Context.ConnectionId, new List<string> { roomName }, (id, list) => {
                list.Add(roomName);
                return list;
            });

            await Clients.Group(roomName).SendAsync("ReceiveRoomMessage", "System", $"{userId} has joined the room '{roomName}'.", "join");
        }

        // Unsubscribes a user from a room and broadcasts their departure.
        public async Task LeaveRoom(string roomName, string userId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, roomName);
            
            if (_userRooms.TryGetValue(Context.ConnectionId, out var rooms))
            {
                rooms.Remove(roomName);
            }

            await Clients.Group(roomName).SendAsync("ReceiveRoomMessage", "System", $"{userId} has left the room '{roomName}'.", "leave");
        }

        // Broadcasts a message to all active members of a specific room.
        public async Task SendRoomMessage(string roomName, string userId, string message)
        {
            await Clients.Group(roomName).SendAsync("ReceiveRoomMessage", userId, message, "message");
        }

        // Connects a user to the dedicated support channel.
        public async Task JoinSupport(string userId)
        {
            await Groups.AddToGroupAsync(Context.ConnectionId, "support");
            
            _userRooms.AddOrUpdate(Context.ConnectionId, 
                new List<string> { "support" }, 
                (id, list) => { list.Add("support"); return list; });

            await Clients.Group("support").SendAsync("ReceiveSupportMessage", "System", $"{userId} has joined support chat.", "join");
        }

        // Broadcasts a message to the support channel.
        public async Task SendSupportMessage(string userId, string message)
        {
            await Clients.Group("support").SendAsync("ReceiveSupportMessage", userId, message, "message");
        }

        // Disconnects a user from the support channel.
        public async Task LeaveSupport(string userId)
        {
            await Groups.RemoveFromGroupAsync(Context.ConnectionId, "support");
            
            if (_userRooms.TryGetValue(Context.ConnectionId, out var rooms))
            {
                rooms.Remove("support");
            }
            
            await Clients.Group("support").SendAsync("ReceiveSupportMessage", "System", $"{userId} has left support chat.", "leave");
        }

        // CONNECTION
        public override async Task OnConnectedAsync()
        {
            Console.WriteLine($"Client connected: {Context.ConnectionId}");
            await base.OnConnectedAsync();
        }
    
        public override async Task OnDisconnectedAsync(Exception? exception)
        {
            var userId = Context.UserIdentifier ?? "Unknown User";

            // Ensure graceful departure notifications if the connection drops unexpectedly.
            if (_userRooms.TryRemove(Context.ConnectionId, out var rooms))
            {
                foreach (var room in rooms)
                {
                    string eventName = room == "support" ? "ReceiveSupportMessage" : "ReceiveRoomMessage";
                    
                    await Clients.Group(room).SendAsync(eventName, "System", $"{userId} has disconnected.", "leave");
                }
            }

            Console.WriteLine($"Client disconnected: {Context.ConnectionId}");
            await base.OnDisconnectedAsync(exception);
        }
    }
}
