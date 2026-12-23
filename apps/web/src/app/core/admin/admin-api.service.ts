import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type {
  AccountRole,
  GameMode,
  GameSettingsUpdate,
  ModeSettings,
  AdminRoom,
  AdminUser,
  AdminUserPage,
  AdminUsersQuery,
  NewAdminMessage,
  PasswordResetLink,
  RoleChange,
  RunningGame,
} from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../api/api-url';

@Injectable({ providedIn: 'root' })
export class AdminApiService {
  private readonly http = inject(HttpClient);

  gameSettings(): Promise<ModeSettings[]> {
    return firstValueFrom(this.http.get<ModeSettings[]>(apiUrl('admin/game-settings')));
  }

  saveGameSettings(mode: GameMode, update: GameSettingsUpdate): Promise<ModeSettings> {
    return firstValueFrom(
      this.http.put<ModeSettings>(apiUrl(`admin/game-settings/${mode}`), update),
    );
  }

  saveGlobalSettings(update: GameSettingsUpdate): Promise<ModeSettings[]> {
    return firstValueFrom(
      this.http.put<ModeSettings[]>(apiUrl('admin/game-settings/global'), update),
    );
  }

  rooms(): Promise<AdminRoom[]> {
    return firstValueFrom(this.http.get<AdminRoom[]>(apiUrl('admin/rooms')));
  }

  runningGames(): Promise<RunningGame[]> {
    return firstValueFrom(this.http.get<RunningGame[]>(apiUrl('admin/games')));
  }

  users({ search, page }: AdminUsersQuery): Promise<AdminUserPage> {
    return firstValueFrom(
      this.http.get<AdminUserPage>(apiUrl('admin/users'), { params: { search, page } }),
    );
  }

  setRole(id: string, role: AccountRole): Promise<AdminUser> {
    const body: RoleChange = { role };
    return firstValueFrom(this.http.put<AdminUser>(apiUrl(`admin/users/${id}/role`), body));
  }

  ban(id: string): Promise<AdminUser> {
    return firstValueFrom(this.http.put<AdminUser>(apiUrl(`admin/users/${id}/ban`), null));
  }

  unban(id: string): Promise<AdminUser> {
    return firstValueFrom(this.http.delete<AdminUser>(apiUrl(`admin/users/${id}/ban`)));
  }

  remove(id: string): Promise<void> {
    return firstValueFrom(this.http.delete<void>(apiUrl(`admin/users/${id}`)));
  }

  sendMessage(message: NewAdminMessage): Promise<void> {
    return firstValueFrom(this.http.post<void>(apiUrl('admin/messages'), message));
  }

  resetLink(id: string): Promise<PasswordResetLink> {
    return firstValueFrom(
      this.http.post<PasswordResetLink>(apiUrl(`admin/users/${id}/reset-link`), null),
    );
  }
}
