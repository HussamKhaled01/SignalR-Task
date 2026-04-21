using Microsoft.AspNetCore.SignalR;

namespace SignalR_Server.Providers
{
    public class CustomUserIdProvider : IUserIdProvider
    {
        public string? GetUserId(HubConnectionContext connection)
        {
            return connection.GetHttpContext()?.Request.Query["userId"].ToString();
        }
    }
}
