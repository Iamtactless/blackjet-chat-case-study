import { MainSchema } from '@blackjet/database';
import { generateUUID } from '@blackjet/uuid';

export class PublicUserLoggedInformation implements MainSchema.NewPublicUserLoggedInformation {
  constructor(
    public readonly id: string,
    public readonly publicUserIdentifier: string,
    public readonly cookie: string | null,
    public readonly platform: string | null,
    public readonly deviceId: string | null,
    public readonly deviceName: string | null,
    public readonly firebaseDeviceToken: string | null,
    public readonly ipv4: string | null,
    public readonly ipv6: string | null,
    public readonly visitedAt: Date,
    public readonly createdAt: Date | null,
    public readonly modifiedAt: Date | null,
  ) {}

  static fromDb(data: MainSchema.PublicUserLoggedInformation): PublicUserLoggedInformation {
    return new PublicUserLoggedInformation(
      data.id,
      data.publicUserIdentifier,
      data.cookie,
      data.platform,
      data.deviceId,
      data.deviceName,
      data.firebaseDeviceToken,
      data.ipv4,
      data.ipv6,
      data.visitedAt,
      data.createdAt,
      data.modifiedAt,
    );
  }

  static create({
    publicUserIdentifier,
    cookie,
    platform,
    deviceId,
    deviceName,
    firebaseDeviceToken,
    ipv4,
    ipv6,
  }: Omit<
    MainSchema.NewPublicUserLoggedInformation,
    'id' | 'createdAt' | 'modifiedAt' | 'visitedAt'
  >): PublicUserLoggedInformation {
    const now = new Date();
    const id = generateUUID();

    return new PublicUserLoggedInformation(
      id,
      publicUserIdentifier,
      cookie ?? null,
      platform ?? null,
      deviceId ?? null,
      deviceName ?? null,
      firebaseDeviceToken ?? null,
      ipv4 ?? null,
      ipv6 ?? null,
      now,
      now,
      now,
    );
  }

  update({
    cookie,
    platform,
    deviceId,
    deviceName,
    firebaseDeviceToken,
    ipv4,
    ipv6,
    visitedAt,
  }: Omit<
    MainSchema.NewPublicUserLoggedInformation,
    'id' | 'createdAt' | 'modifiedAt'
  >): PublicUserLoggedInformation {
    return new PublicUserLoggedInformation(
      this.id,
      this.publicUserIdentifier,
      cookie ?? null,
      platform ?? null,
      deviceId ?? null,
      deviceName ?? null,
      firebaseDeviceToken ?? null,
      ipv4 ?? null,
      ipv6 ?? null,
      visitedAt,
      this.createdAt,
      new Date(),
    );
  }
}
