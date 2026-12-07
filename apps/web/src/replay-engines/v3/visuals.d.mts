import { GameState, GameEvent } from './game.mjs';

interface Palette {
    bubbles: string[];
    rim: string;
    shade: string;
    board: string;
    line: string;
    aim: string;
    danger: string;
    burning: string;
    text: string;
    font: string;
}

declare class BoardRenderer {
    private readonly app;
    private readonly world;
    private readonly draw;
    private readonly garbageCount;
    private effects;
    private constructor();
    static preload(): Promise<void>;
    static create(host: HTMLElement, palette: Palette): Promise<BoardRenderer>;
    render(state: GameState, t: number, now: number, events: GameEvent[]): void;
    destroy(): void;
}

export { BoardRenderer };
export type { Palette };
