import { Injectable, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { type RouterStateSnapshot, TitleStrategy } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class PageTitle extends TitleStrategy {
  private readonly title = inject(Title);
  private page = this.title.getTitle();
  private alert: string | null = null;

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.page = this.buildTitle(snapshot) ?? this.page;
    this.show();
  }

  setAlert(alert: string | null): void {
    this.alert = alert;
    this.show();
  }

  private show(): void {
    this.title.setTitle(this.alert ?? this.page);
  }
}
