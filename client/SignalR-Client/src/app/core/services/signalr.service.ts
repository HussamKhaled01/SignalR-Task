import { Injectable, signal } from '@angular/core';
import * as signalR from '@microsoft/signalr';
import { environment } from '../../../environments/environment';


// Represents a standard chat message payload received from the Hub.

export interface ChatMessage {
  user: string;
  message: string;
  time: Date;
  type?: 'join' | 'leave' | 'message';
}


// Core service managing the SignalR WebSocket connection and reactive state for real-time features.

@Injectable({
  providedIn: 'root'
})
export class SignalrService {

  private hubConnection!: signalR.HubConnection;

  // Reactive state signals for UI data binding
  notifications = signal<string[]>([]);
  privateMessages = signal<ChatMessage[]>([]);
  roomMessages = signal<ChatMessage[]>([]);
  supportMessages = signal<ChatMessage[]>([]);
  connectionStatus = signal<string>('Disconnected');
  currentUserId = signal<string>('');

  // Initializes the SignalR connection, attaches the user identifier via query parameters,
  // and registers hub event listeners.
  async startConnection(userId: string): Promise<void> {
    this.currentUserId.set(userId);

    this.hubConnection = new signalR.HubConnectionBuilder()
      .withUrl(`${environment.hubUrl}?userId=${userId}`)
      .withAutomaticReconnect()
      .build();

    this.registerEventListeners();

    try {
      await this.hubConnection.start();
      this.connectionStatus.set('Connected');
      console.log('SignalR Connected! Connection ID:', this.hubConnection.connectionId);
    } catch (error) {
      this.connectionStatus.set('Error');
      console.error('SignalR Connection Error:', error);
    }

    this.hubConnection.onreconnecting(() => this.connectionStatus.set('Reconnecting...'));
    this.hubConnection.onreconnected(() => this.connectionStatus.set('Connected'));
    this.hubConnection.onclose(() => this.connectionStatus.set('Disconnected'));
  }


  // Registers client-side handlers to process incoming push events from the Hub.
  private registerEventListeners(): void {

    this.hubConnection.on('ReceiveNotification', (message: string) => {
      this.notifications.update(current => [...current, message]);
    });

    this.hubConnection.on('ReceivePrivateMessage', (senderUserId: string, message: string, type: any) => {
      const chatMessage: ChatMessage = {
        user: senderUserId,
        message: message,
        time: new Date(),
        type: type
      };
      this.privateMessages.update(current => [...current, chatMessage]);
    });

    this.hubConnection.on('ReceiveRoomMessage', (userId: string, message: string, type: any) => {
      const chatMessage: ChatMessage = {
        user: userId,
        message: message,
        time: new Date(),
        type: type
      };
      this.roomMessages.update(current => [...current, chatMessage]);
    });

    this.hubConnection.on('ReceiveSupportMessage', (userId: string, message: string, type: any) => {
      const chatMessage: ChatMessage = {
        user: userId,
        message: message,
        time: new Date(),
        type: type
      };
      this.supportMessages.update(current => [...current, chatMessage]);
    });
  }


  // Invokes the Hub method to broadcast a global notification.
  async sendNotification(message: string): Promise<void> {
    await this.hubConnection.invoke('SendNotification', message);
  }

  // Invokes the Hub method to send a direct message to a specific user. 
  async sendPrivateMessage(targetUserId: string, message: string): Promise<void> {
    await this.hubConnection.invoke('SendPrivateMessage', this.currentUserId(), targetUserId, message);
  }

  // Subscribes the current connection to a specific group/room. 
  async joinRoom(roomName: string): Promise<void> {
    await this.hubConnection.invoke('JoinRoom', roomName, this.currentUserId());
  }

  // Unsubscribes the current connection from a specific group/room. 
  async leaveRoom(roomName: string): Promise<void> {
    await this.hubConnection.invoke('LeaveRoom', roomName, this.currentUserId());
  }

  // Broadcasts a message to all members currently subscribed to the room. 
  async sendRoomMessage(roomName: string, message: string): Promise<void> {
    await this.hubConnection.invoke('SendRoomMessage', roomName, this.currentUserId(), message);
  }

  // Subscribes the user to the dedicated support channel. 
  async joinSupport(): Promise<void> {
    await this.hubConnection.invoke('JoinSupport', this.currentUserId());
  }

  // Broadcasts a message to the support channel. 
  async sendSupportMessage(message: string): Promise<void> {
    await this.hubConnection.invoke('SendSupportMessage', this.currentUserId(), message);
  }

  // Unsubscribes the user from the support channel. 
  async leaveSupport(): Promise<void> {
    await this.hubConnection.invoke('LeaveSupport', this.currentUserId());
  }

  // Safely terminates the SignalR connection and resets status. 
  async stopConnection(): Promise<void> {

    if (this.hubConnection) {
      await this.hubConnection.stop();

      this.connectionStatus.set('Disconnected');
      console.log('SignalR Disconnected');
    }
  }
}
