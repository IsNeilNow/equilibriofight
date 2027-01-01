/** Recuerda los últimos usados y avisa cuál soltar cuando ya no caben. */
export class Recent {
  private readonly list: string[] = [];
  constructor(private readonly most: number, private readonly drop: (key: string) => void) {}
  keep(key: string): void {
    const at = this.list.indexOf(key);
    if (at >= 0) this.list.splice(at, 1);
    this.list.push(key);
    while (this.list.length > this.most) this.drop(this.list.shift()!);
  }
}
