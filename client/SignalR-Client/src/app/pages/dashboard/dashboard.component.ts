import { Component, effect, inject, OnDestroy, OnInit, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { MessageService } from 'primeng/api';
import { ToastModule } from 'primeng/toast';
import { CardModule } from 'primeng/card';
import { ButtonModule } from 'primeng/button';
import { InputGroupModule } from 'primeng/inputgroup';
import { InputGroupAddonModule } from 'primeng/inputgroupaddon';
import { InputTextModule } from 'primeng/inputtext';
import { BadgeModule } from 'primeng/badge';
import { DividerModule } from 'primeng/divider';
import { SignalrService } from '../../core/services/signalr.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [
    FormsModule,
    DatePipe,
    ToastModule,
    CardModule,
    ButtonModule,
    InputGroupModule,
    InputGroupAddonModule,
    InputTextModule,
    BadgeModule,
    DividerModule,
  ],
  providers: [MessageService],
  templateUrl: './dashboard.component.html',
  styleUrl: './dashboard.component.css',
})
export class DashboardComponent implements OnInit, OnDestroy {
  signalrService = inject(SignalrService);
  private messageService = inject(MessageService);



  userId = signal('');
  isConnected = signal(false);

  notificationText = signal('');

  targetUserId = signal('');
  privateMessageText = signal('');

  roomName = signal('');
  currentRoom = signal('');
  roomMessageText = signal('');
  hasJoinedRoom = signal(false);

  supportOpen = signal(false);
  supportMessageText = signal('');
  hasJoinedSupport = signal(false);

  constructor() {

    effect(() => {
      const allNotifications = this.signalrService.notifications();
      if (allNotifications.length > 0) {
        const latest = allNotifications[allNotifications.length - 1];
        this.messageService.add({
          severity: 'info',
          summary: '📢 System Notification',
          detail: latest,
          life: 5000 
        });
      }
    });
  }



  async ngOnInit(): Promise<void> {
  }

  async ngOnDestroy(): Promise<void> {
    await this.signalrService.stopConnection();
  }


  async connect(): Promise<void> {
    if (!this.userId()) return;
    await this.signalrService.startConnection(this.userId());
    this.isConnected.set(true);
  }


  async sendNotification(): Promise<void> {
    if (!this.notificationText()) return;
    await this.signalrService.sendNotification(this.notificationText());
    this.notificationText.set(''); // Clear the input
  }


  async sendPrivateMessage(): Promise<void> {
    if (!this.privateMessageText() || !this.targetUserId()) return;
    await this.signalrService.sendPrivateMessage(
      this.targetUserId(),
      this.privateMessageText()
    );
    this.privateMessageText.set(''); 
  }


  async joinRoom(): Promise<void> {
    if (!this.roomName()) return;
    await this.signalrService.joinRoom(this.roomName());
    this.currentRoom.set(this.roomName());
    this.hasJoinedRoom.set(true);
  }

  async leaveRoom(): Promise<void> {
    if (!this.currentRoom()) return;
    await this.signalrService.leaveRoom(this.currentRoom());
    this.hasJoinedRoom.set(false);
    this.currentRoom.set('');
  }

  async sendRoomMessage(): Promise<void> {
    if (!this.roomMessageText() || !this.currentRoom()) return;
    await this.signalrService.sendRoomMessage(
      this.currentRoom(),
      this.roomMessageText()
    );
    this.roomMessageText.set(''); 
  }


  async toggleSupport(): Promise<void> {
    this.supportOpen.update(open => !open);

    if (this.supportOpen() && !this.hasJoinedSupport()) {
      await this.signalrService.joinSupport();
      this.hasJoinedSupport.set(true);
    }
  }

  async sendSupportMessage(): Promise<void> {
    if (!this.supportMessageText()) return;
    await this.signalrService.sendSupportMessage(this.supportMessageText());
    this.supportMessageText.set('');
  }

  async closeSupport(): Promise<void> {
    this.supportOpen.set(false);
    if (this.hasJoinedSupport()) {
      await this.signalrService.leaveSupport();
      this.hasJoinedSupport.set(false);
    }
  }
}
