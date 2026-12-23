import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('blubbioDiscord', (appId: string, activity: object | null): void =>
  ipcRenderer.send('discord', appId, activity),
);
