import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import type {
  ChannelStats,
  FriendRequest,
  FriendsOverview,
  NewsItem,
  PlayerCard,
} from '@blubbio/shared';
import { firstValueFrom } from 'rxjs';
import { apiUrl } from '../api/api-url';

@Injectable({ providedIn: 'root' })
export class ChannelApiService {
  private readonly http = inject(HttpClient);

  stats(): Promise<ChannelStats> {
    return firstValueFrom(this.http.get<ChannelStats>(apiUrl('channel/stats')));
  }

  news(): Promise<NewsItem[]> {
    return firstValueFrom(this.http.get<NewsItem[]>(apiUrl('channel/news')));
  }

  searchPlayers(query: string): Promise<PlayerCard[]> {
    return firstValueFrom(
      this.http.get<PlayerCard[]>(apiUrl('players/search'), { params: { query } }),
    );
  }

  // Users only
  friends(): Promise<FriendsOverview> {
    return firstValueFrom(this.http.get<FriendsOverview>(apiUrl('friends')));
  }

  // Asks them, or accepts their request.
  addFriend(username: string): Promise<FriendsOverview> {
    const body: FriendRequest = { username };
    return firstValueFrom(this.http.post<FriendsOverview>(apiUrl('friends'), body));
  }

  // Ends the friendship, or takes back or turns down a request.
  removeFriend(username: string): Promise<FriendsOverview> {
    return firstValueFrom(
      this.http.delete<FriendsOverview>(apiUrl(`friends/${encodeURIComponent(username)}`)),
    );
  }
}
