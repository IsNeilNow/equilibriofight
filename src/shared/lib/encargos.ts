/**
 * Dibujos, fondos, retratos y sonidos viajan como scripts: al leerse, cada uno entrega su carga llamando a una función
 * global con su nombre. Aquí se lleva la cuenta de quién espera cuál. Si el mismo se pide otra vez cuando ya viene en
 * camino, es un solo viaje y llega a todos: nadie se queda esperando a uno que otro ya recogió.
 */
export class Courier<Load> {
  private readonly trips = new Map<string, { readonly arrival: Promise<Load>; readonly deliver: (load: Load) => void }>();
  private readonly queue: (() => void)[] = [];
  private away = 0;

  /** `hands` = cuántos se traen a la vez. Los paquetes grandes, de dos en dos: más no llegan antes y todos juntos llenan la memoria. */
  constructor(private readonly hands = Infinity) {}

  /** La llama el propio script. */
  readonly receive = (name: string, load: Load): void => this.trips.get(name)?.deliver(load);

  /** Se rompe si el archivo no está, o si se leyó pero no entregó nada: está cortado o es de otra entrega. */
  fetch(name: string, url: string): Promise<Load> {
    const coming = this.trips.get(name);
    if (coming) return coming.arrival;
    let deliver: (load: Load) => void = () => undefined;
    const arrival = new Promise<Load>((resolve, reject) => {
      const script = document.createElement('script');
      let over = false;
      const finish = (): boolean => {
        if (over) return false;
        over = true;
        this.trips.delete(name);
        script.remove();
        this.away--;
        this.queue.shift()?.();
        return true;
      };
      deliver = (load) => { if (finish()) resolve(load); };
      const fail = (): void => { if (finish()) reject(new Error(`No encuentro ${url}`)); };
      script.async = true;
      script.onload = fail;
      script.onerror = fail;
      const go = (): void => { this.away++; script.src = url; document.head.append(script); };
      if (this.away < this.hands) go();
      else this.queue.push(go);
    });
    this.trips.set(name, { arrival, deliver: (load) => deliver(load) });
    return arrival;
  }
}
