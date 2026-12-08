import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { RequestMethod } from '@nestjs/common';
import { GUARDS_METADATA, METHOD_METADATA, PATH_METADATA } from '@nestjs/common/constants';
import { MESSAGE_METADATA } from '@nestjs/websockets/constants';
import { AdminAuthGuard, JwtAuthGuard, UserAuthGuard } from '../auth/jwt-auth.guard';
import { McpAccessGuard } from '../mcp/mcp-access.guard';

export const SOURCE = join(__dirname, '..');

export type Access = 'public' | 'signedIn' | 'usersOnly' | 'adminOnly' | 'mcpToken';

export interface Route {
  name: string;
  method: string;
  path: string;
  access: Access;
}

type Handler = (...args: never[]) => unknown;

export function sourceFiles(suffix: string): string[] {
  return readdirSync(SOURCE, { recursive: true, encoding: 'utf8' })
    .filter((file) => file.endsWith(suffix))
    .map((file) => join(SOURCE, file));
}

function pathOf(...parts: unknown[]): string {
  const segments = parts
    .flatMap((part) => (Array.isArray(part) ? part : [part]))
    .filter((part): part is string => typeof part === 'string')
    .flatMap((part) => part.split('/'))
    .filter((segment) => segment !== '');
  return `/${segments.join('/')}`;
}

function handlersOf(target: object): Handler[] {
  const prototype: unknown = Reflect.get(target, 'prototype');
  if (typeof prototype !== 'object' || prototype === null) return [];
  return Object.getOwnPropertyNames(prototype)
    .filter((name) => name !== 'constructor')
    .map((name): unknown => Reflect.get(prototype, name))
    .filter((handler): handler is Handler => typeof handler === 'function');
}

function accessOf(...targets: object[]): Access {
  const guards = targets.flatMap((target): unknown[] => {
    const found: unknown = Reflect.getMetadata(GUARDS_METADATA, target);
    return Array.isArray(found) ? found : [];
  });
  if (guards.includes(McpAccessGuard)) return 'mcpToken';
  if (guards.includes(AdminAuthGuard)) return 'adminOnly';
  if (guards.includes(UserAuthGuard)) return 'usersOnly';
  if (guards.includes(JwtAuthGuard)) return 'signedIn';
  return 'public';
}

async function exportedClasses(suffix: string): Promise<object[]> {
  const classes: object[] = [];
  for (const file of sourceFiles(suffix)) {
    const exported: Record<string, unknown> = await import(file);
    for (const value of Object.values(exported)) {
      if (typeof value === 'function') classes.push(value);
    }
  }
  return classes;
}

export async function httpRoutes(): Promise<Route[]> {
  const routes: Route[] = [];
  for (const controller of await exportedClasses('.controller.ts')) {
    const base: unknown = Reflect.getMetadata(PATH_METADATA, controller);
    if (base === undefined) continue;
    for (const handler of handlersOf(controller)) {
      const method: unknown = Reflect.getMetadata(METHOD_METADATA, handler);
      if (typeof method !== 'number') continue;
      const verb = RequestMethod[method];
      const path = pathOf(base, Reflect.getMetadata(PATH_METADATA, handler));
      routes.push({
        name: `${verb} ${path}`,
        method: verb,
        path,
        access: accessOf(controller, handler),
      });
    }
  }
  return routes.toSorted((a, b) => a.name.localeCompare(b.name));
}

export async function socketEvents(): Promise<string[]> {
  const events: string[] = [];
  for (const gateway of await exportedClasses('.gateway.ts')) {
    for (const handler of handlersOf(gateway)) {
      const event: unknown = Reflect.getMetadata(MESSAGE_METADATA, handler);
      if (typeof event === 'string') events.push(`socket ${event}`);
    }
  }
  return events.toSorted();
}
