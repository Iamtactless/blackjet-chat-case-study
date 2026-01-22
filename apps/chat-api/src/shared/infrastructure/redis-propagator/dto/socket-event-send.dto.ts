import { RedisSocketEventEmitDTO } from '~/shared/infrastructure/redis-propagator/dto/socket-event-emit.dto';

export class RedisSocketEventSendDTO extends RedisSocketEventEmitDTO {
  public readonly userId: string;
  public readonly socketId: string;
}
