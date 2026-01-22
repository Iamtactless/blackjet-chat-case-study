import { generateUUID } from '@blackjet/uuid';

import { getDisplayName } from './display-name';

import {
  MEMBERSHIP_STATUS,
  MembershipStatus,
  USER_TYPE,
} from '~/modules/chat/domain/constants/chat.constants';
import { SessionQueryResult } from '~/modules/chat/domain/types/broadcast-session.type';
import { GetAdminSessionDto } from '~/modules/chat/presentation/dtos/get-admin-session-list.dto';

type UserObject = NonNullable<GetAdminSessionDto['user']>;

export function buildUserObject(
  session: SessionQueryResult,
): GetAdminSessionDto['user'] {
  if (session.isPublicUser) {
    return buildPublicUser(session);
  }

  if (session.userId) {
    return buildRegisteredUser(session);
  }

  return undefined;
}

function buildPublicUser(session: SessionQueryResult): UserObject {
  return {
    id: session.publicUserIdentifier ?? generateUUID(),
    name: session.publicUserName ?? 'PUblic User',
    type: USER_TYPE.PUBLIC,
    isPublicUser: true,
    // Public users don't have these fields
    email: undefined,
    avatarUrl: undefined,
    firstName: undefined,
    middleName: undefined,
    lastName: undefined,
    preferredName: undefined,
    // Default membership for public users
    membership: {
      status: MEMBERSHIP_STATUS.PUBLIC_USER,
      name: null,
      activationDate: null,
    },
    // Public users might have device info from session metadata
    device: extractDeviceInfoFromMetadata(session),
  };
}

function buildRegisteredUser(session: SessionQueryResult): UserObject {
  const displayName = getDisplayName({
    preferredName: session.userPreferredName,
    fullLegalName: session.userFullLegalName,
    firstName: session.userFirstName,
    lastName: session.userLastName,
  });

  return {
    id: session.userId!,
    name: displayName,
    type: USER_TYPE.USER,
    isPublicUser: false,
    email: session.userEmail ?? undefined,
    avatarUrl: undefined, // Add if you have avatar URL field
    firstName: session.userFirstName ?? undefined,
    middleName: session.userMiddleName ?? undefined,
    lastName: session.userLastName ?? undefined,
    preferredName: session.userPreferredName ?? undefined,
    membership: buildMembershipInfo(session),
    device: buildDeviceInfo(session),
  };
}

/**
 * Determine membership status based on userMembership data
 *
 * Status logic:
 * - 'free_member': No membership record exists
 * - 'ended': Membership has endedAt date
 * - 'pending_activation': Membership exists but activationDate is null
 * - 'active': Membership has activationDate and no endedAt
 * - 'public_user': For public users (handled separately)
 */
function determineMembershipStatus(
  session: SessionQueryResult,
): MembershipStatus {
  if (!session.userMembershipId) {
    return MEMBERSHIP_STATUS.FREE_MEMBER;
  }

  if (session.membershipEndedAt && session.membershipEndedAt <= new Date()) {
    return MEMBERSHIP_STATUS.ENDED;
  }

  if (
    !session.membershipActivationDate ||
    session.membershipActivationDate > new Date()
  ) {
    return MEMBERSHIP_STATUS.PENDING_ACTIVATION;
  }

  return MEMBERSHIP_STATUS.ACTIVE;
}

function buildMembershipInfo(
  session: SessionQueryResult,
): UserObject['membership'] {
  const status = determineMembershipStatus(session);

  return {
    status,
    name: session.membershipName ?? null,
    activationDate: session.membershipActivationDate ?? null,
  };
}

function buildDeviceInfo(session: SessionQueryResult): UserObject['device'] {
  return {
    platform: session.devicePlatform ?? null,
    deviceId: session.deviceId ?? null,
    deviceName: session.deviceName ?? null,
  };
}

function extractDeviceInfoFromMetadata(
  session: SessionQueryResult,
): UserObject['device'] {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const metadata = session.metadata as Record<string, any> | null;

  if (!metadata) {
    return {
      platform: null,
      deviceId: null,
      deviceName: null,
    };
  }

  if (metadata.device) {
    return {
      platform: metadata.device.platform ?? null,
      deviceId: metadata.device.deviceId ?? null,
      deviceName: metadata.device.deviceName ?? null,
    };
  }

  return {
    platform: metadata.platform ?? null,
    deviceId: metadata.deviceId ?? null,
    deviceName: metadata.deviceName ?? null,
  };
}
