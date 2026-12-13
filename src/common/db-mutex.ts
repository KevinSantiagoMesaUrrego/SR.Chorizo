import { Global, Injectable, Module } from '@nestjs/common';

/**
 * SQLite usa una sola conexión: serializamos las operaciones críticas
 * (cobrar, entradas/mermas) para que dos peticiones no se mezclen en la misma transacción.
 * Reemplaza a los bloqueos de fila (pessimistic_write), que SQLite no tiene.
 */
@Injectable()
export class DbMutex {
  private tail: Promise<unknown> = Promise.resolve();

  run<T>(fn: () => Promise<T>): Promise<T> {
    const result = this.tail.then(fn);
    this.tail = result.catch(() => undefined);
    return result;
  }
}

@Global()
@Module({ providers: [DbMutex], exports: [DbMutex] })
export class CommonModule {}
