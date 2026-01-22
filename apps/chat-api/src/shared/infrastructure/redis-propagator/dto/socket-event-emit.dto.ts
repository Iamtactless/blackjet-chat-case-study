export class RedisSocketEventEmitDTO {
  public readonly event: string;
  public readonly data: unknown;
  public readonly namespace?: string;
  public readonly targetSocketIds?: string[];
  public readonly targetRoom?: string;
  public readonly excludeSocketIds?: string[];
}
