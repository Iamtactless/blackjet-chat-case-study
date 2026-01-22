import { eq, MainDrizzleTransactionScope, MainSchema } from '@blackjet/database';
import { generateUUID } from '@blackjet/uuid';

import { REVIEWER_CONFIG } from '../constants/reviewer-account.constant';

/**
 * Result interface for reviewer account operations
 */
export interface ReviewerAccountResult {
  success: boolean;
  changes: string[];
  userId?: string;
}

const { users, userOnboardingProgress } = MainSchema;

/**
 * Find or create user and update details
 */
export async function createOrUpdateUser(
  tx: MainDrizzleTransactionScope,
  config: typeof REVIEWER_CONFIG,
  existingUser?: MainSchema.User,
): Promise<ReviewerAccountResult> {
  const changes: string[] = [];
  let userId: string;

  if (existingUser) {
    userId = existingUser.id;

    // Check what needs to be updated
    if (existingUser.fullLegalName !== config.fullLegalName) {
      changes.push(`Name: "${existingUser.fullLegalName}" → "${config.fullLegalName}"`);
    }
    if (existingUser.preferredName !== config.preferredName) {
      changes.push(`Preferred name: "${existingUser.preferredName}" → ${config.preferredName}`);
    }
    if (existingUser.phone !== config.phone) {
      changes.push(`Phone: "${existingUser.phone}" → "${config.phone}"`);
    }

    const userBirthday = existingUser.birthday
      ? new Date(existingUser.birthday).toISOString().split('T')[0]
      : null;
    const expectedBirthday = config.birthday.toISOString().split('T')[0];
    if (existingUser.birthday && userBirthday !== expectedBirthday) {
      changes.push(`Birthday: ${userBirthday} → ${expectedBirthday}`);
    }

    if (!existingUser.isEmailVerified) {
      changes.push('Email verification: false → true');
    }
    if (!existingUser.isPhoneVerified) {
      changes.push('Phone verification: false → true');
    }

    if (changes.length > 0) {
      await tx
        .update(users)
        .set({
          fullLegalName: config.fullLegalName,
          preferredName: config.preferredName,
          firstName: 'App',
          lastName: 'Reviewer',
          phone: config.phone,
          birthday: config.birthday.toISOString(),
          isEmailVerified: true,
          isPhoneVerified: true,
          modifiedAt: new Date(),
        })
        .where(eq(users.id, userId));
    }
  } else {
    userId = generateUUID();
    await tx.insert(users).values({
      id: userId,
      email: config.email,
      fullLegalName: config.fullLegalName,
      preferredName: config.preferredName,
      firstName: 'App',
      lastName: 'Reviewer',
      phone: config.phone,
      birthday: config.birthday.toISOString(),
      isEmailVerified: true,
      isPhoneVerified: true,
      isFirstTimer: false,
      createdAt: new Date(),
      modifiedAt: new Date(),
    });
    changes.push(`Created user: ${config.email}`);
  }

  return { success: true, changes, userId };
}

/**
 * Update onboarding progress for user
 */
export async function updateOnboardingProgress(
  tx: MainDrizzleTransactionScope,
  userId: string,
): Promise<ReviewerAccountResult> {
  const changes: string[] = [];

  const existingOnboarding = await tx.query.userOnboardingProgress.findFirst({
    where: progress => eq(progress.userId, userId),
  });

  if (existingOnboarding) {
    await tx
      .update(userOnboardingProgress)
      .set({
        isEmailFieldCompleted: true,
        isPhoneFieldCompleted: true,
        isInformationPageCompleted: true,
        isMembershipPaymentPageCompleted: true,
        onboardStatus: true,
        privacyPolicyTermsOfUse: true,
        modifiedAt: new Date(),
      })
      .where(eq(userOnboardingProgress.id, existingOnboarding.id));
    changes.push('Updated onboarding progress');
  } else {
    await tx.insert(userOnboardingProgress).values({
      id: generateUUID(),
      userId,
      isEmailFieldCompleted: true,
      isPhoneFieldCompleted: true,
      isInformationPageCompleted: true,
      isMembershipPaymentPageCompleted: true,
      onboardStatus: true,
      privacyPolicyTermsOfUse: true,
      createdAt: new Date(),
      modifiedAt: new Date(),
    });
    changes.push('Created onboarding progress');
  }

  return { success: true, changes };
}

/**
 * Update OTP record for user
 */
export async function updateOtpRecord(
  tx: MainDrizzleTransactionScope,
  userId: string,
  otpCode: string,
): Promise<ReviewerAccountResult> {
  const changes: string[] = [];
  const { userOtp } = MainSchema;

  await tx.delete(userOtp).where(eq(userOtp.userId, userId));
  await tx.insert(userOtp).values({
    id: generateUUID(),
    userId,
    otp: parseInt(otpCode),
    createdAt: new Date(),
    modifiedAt: new Date(),
  });
  changes.push(`Set OTP: ${otpCode}`);

  return { success: true, changes };
}

/**
 * Ensure ID verification is verified for user
 */
export async function ensureIdVerification(
  tx: MainDrizzleTransactionScope,
  userId: string,
): Promise<ReviewerAccountResult> {
  const changes: string[] = [];
  const { userVerifications } = MainSchema;

  const existingVerification = await tx.query.userVerifications.findFirst({
    where: verification => eq(verification.userId, userId),
  });

  if (!existingVerification) {
    await tx.insert(userVerifications).values({
      userId,
      verificationType: 'PASSPORT',
      verifyStatus: 'VERIFIED',
      submittedAt: new Date(),
      verifiedAt: new Date(),
      personalInfoChangeCount: 0,
    });
    changes.push('Created ID verification (VERIFIED)');
  } else if (existingVerification.verifyStatus !== 'VERIFIED') {
    await tx
      .update(userVerifications)
      .set({
        verifyStatus: 'VERIFIED',
        verifiedAt: new Date(),
      })
      .where(eq(userVerifications.id, existingVerification.id));
    changes.push('Updated ID verification to VERIFIED');
  }

  return { success: true, changes };
}

/**
 * Find Unlimited Elite membership ID by name
 */
export async function findUnlimitedEliteMembershipId(
  tx: MainDrizzleTransactionScope,
): Promise<string | null> {
  const membership = await tx.query.memberships.findFirst({
    where: ms => eq(ms.name, 'Unlimited Elite'),
  });

  return membership?.id || null;
}

/**
 * Ensure Unlimited Elite membership for user
 */
export async function ensureUnlimitedEliteMembership(
  tx: MainDrizzleTransactionScope,
  userId: string,
): Promise<ReviewerAccountResult> {
  const changes: string[] = [];
  const { userMemberships, userLoggedInformation } = MainSchema;

  const existingMemberships = await tx.query.userMemberships.findMany({
    where: membership => eq(membership.userId, userId),
  });

  const activeMembership = existingMemberships.find(m => !m.endedAt || m.endedAt > new Date());
  const unlimitedEliteId = await findUnlimitedEliteMembershipId(tx);

  if (!unlimitedEliteId) {
    return { success: false, changes: ['Unlimited Elite membership not found'] };
  }

  if (activeMembership) {
    if (activeMembership.membershipId !== unlimitedEliteId) {
      await tx
        .update(userMemberships)
        .set({
          membershipId: unlimitedEliteId,
          modifiedAt: new Date(),
        })
        .where(eq(userMemberships.id, activeMembership.id));
      changes.push('Updated membership to Unlimited Elite');
    }
  } else {
    // Create logged information record first
    const loggedInfoId = generateUUID();
    await tx.insert(userLoggedInformation).values({
      id: loggedInfoId,
      userId,
      ipv4: '127.0.0.1',
      deviceName: 'Reviewer Account Script',
      createdAt: new Date(),
    });

    await tx.insert(userMemberships).values({
      id: generateUUID(),
      userId,
      membershipId: unlimitedEliteId,
      price: '0.00',
      activationDate: new Date(),
      purchasedAt: new Date(),
      userLoggedInformationId: loggedInfoId,
      createdAt: new Date(),
      modifiedAt: new Date(),
    });
    changes.push('Created Unlimited Elite membership (never expires)');
  }

  return { success: true, changes };
}

/**
 * Update inventory for user
 */
export async function updateInventory(
  tx: MainDrizzleTransactionScope,
  userId: string,
  guestPasses: number,
  resetVouchers: number,
): Promise<ReviewerAccountResult> {
  const changes: string[] = [];
  const { userInventories } = MainSchema;

  const existingInventory = await tx.query.userInventories.findFirst({
    where: inventory => eq(inventory.userId, userId),
  });

  const needsUpdate =
    !existingInventory ||
    existingInventory.guestPasses !== guestPasses ||
    existingInventory.resetVouchers !== resetVouchers;

  if (needsUpdate) {
    const inventoryData = {
      guestPasses,
      resetVouchers,
      unavailableGuestPasses: 0,
      underwayGuestPasses: 0,
      guestPassesInPenalty: 0,
      petPasses: 0,
      petPassesInPenalty: 0,
      availableReusables: 0,
      unavailableReusables: 0,
      reusablesInPenalty: 0,
      modifiedAt: new Date(),
    };

    if (existingInventory) {
      await tx
        .update(userInventories)
        .set(inventoryData)
        .where(eq(userInventories.id, existingInventory.id));
      changes.push(`Updated inventory: ${guestPasses} GP, ${resetVouchers} RSV`);
    } else {
      await tx.insert(userInventories).values({
        id: generateUUID(),
        userId,
        ...inventoryData,
        createdAt: new Date(),
      });
      changes.push(`Created inventory: ${guestPasses} GP, ${resetVouchers} RSV`);
    }
  }

  return { success: true, changes };
}
