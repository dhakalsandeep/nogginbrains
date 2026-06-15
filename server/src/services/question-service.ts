/**
 * Re-export of the shared question picker. The logic lives in @shared
 * so that the seed script and any future tooling can use it without
 * pulling in the server's config / Prisma / etc.
 */

export {
  TEST_CONFIG,
  pickChallengeSet,
  pickDailyTest,
  pickFullTest,
  type PickedTest,
} from '@nogginbrains/shared';
