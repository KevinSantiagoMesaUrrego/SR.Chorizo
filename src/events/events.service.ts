import { Injectable } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';

export interface DomainEvent {
  type: 'sale.created' | 'inventory.changed';
  data: unknown;
}

/**
 * Bus en memoria para tiempo real (HU05: latencia < 5 s).
 * Si algún día hay varias instancias del API, reemplazar por Redis pub/sub.
 */
@Injectable()
export class EventsService {
  private readonly subject = new Subject<DomainEvent>();

  emit(event: DomainEvent) {
    this.subject.next(event);
  }

  stream(): Observable<DomainEvent> {
    return this.subject.asObservable();
  }
}
