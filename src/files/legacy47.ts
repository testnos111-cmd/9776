import * as express from 'express';
import { Client, Handler, Util } from '../libs';

/**
 * CookieRun 1.47 compatibility layer.
 *
 * 1.47 predates several of the episode-* endpoint names used by the newer
 * server. The original client also sends a larger set of auxiliary .ds
 * requests. Keep those names working without disturbing the 10.01 routes.
 */
const router = express.Router();
const libs = new Client.Client;

function complete(req: express.Request, res: express.Response, data: object = {}) {
    // Force protocol-key detection before composing the encrypted response.
    try {
        Util.parsePacket(req);
    } catch (_) {
        // Some auxiliary endpoints can be called without a payload. In that
        // case the response falls back to the current protocol key.
    }
    return Util.sendPacket(res, data, 200, 'COMPLETE');
}

router.post('/check/webServerCheck.ds', Handler.asyncHandler(async (req, res) => {
    return complete(req, res, { result: 1, success: true });
}));

// Old 1.47 names -> current implementation.
router.post('/member/initMember.ds', libs.ApiClient.isVaildUser, Handler.asyncHandler(libs.ApiClient.getInitData));
router.post('/member/defaultUserInfo.ds', libs.ApiClient.isVaildUser, Handler.asyncHandler(libs.ApiClient.getInitData));
router.post('/member/defaultMemberInfo.ds', libs.ApiClient.isVaildUser, Handler.asyncHandler(libs.ApiClient.getInitData));
router.post('/member/weeklyRank.ds', libs.ApiClient.isVaildUser, Handler.asyncHandler(libs.ApiClient.getEpisodeWeeklyRank));
router.post('/member/logout.ds', libs.ApiClient.isVaildUser, Handler.asyncHandler(libs.ApiClient.logout));
router.post('/member/setReceiveKakaoMessage.ds', libs.ApiClient.isVaildUser, Handler.asyncHandler(libs.ApiClient.setPushStatus));
router.post('/game/beforePlay.ds', libs.ApiClient.isVaildUser, Handler.asyncHandler(libs.ApiClient.episodeBeforePlay));
router.post('/game/afterPlay.ds', libs.ApiClient.isVaildUser, Handler.asyncHandler(libs.ApiClient.episodeAfterPlay));

// Explicit aliases seen in the 1.47 binary for the newer route spellings.
router.post('/member/episodeDefaultMemberInfo.ds', libs.ApiClient.isVaildUser, Handler.asyncHandler(libs.ApiClient.getEpisodeDefaultMemberInfo));
router.post('/member/episodeDefaultUserInfo.ds', libs.ApiClient.isVaildUser, Handler.asyncHandler(libs.ApiClient.getEpisodeDefaultMemberInfo));
router.post('/member/friendInfo2.ds', libs.ApiClient.isVaildUser, Handler.asyncHandler(libs.ApiClient.getEpisodeFriendInfo));

// Client-side protocol/integrity probe; it can happen before a member token
// exists, so keep it independent of database authentication.
router.post('/check/cryptoCheck.ds', Handler.asyncHandler(async (req, res) => {
    return complete(req, res, { result: 1, success: true });
}));

// The following services are optional/secondary in 1.47. Returning a valid
// encrypted COMPLETE packet keeps the old client moving when those features
// are not implemented by the newer server core.
const AUTH_STUB_PATHS = [
    '/reward/activityPoint.ds',
    '/reward/addActivityPoint.ds',
    '/reward/reviewReward.ds',
    '/reward/giveMeCoinRequest.ds',
    '/reward/dailyBonus3.ds',
    '/reward/specialEvent.ds',
    '/reward/inviteFriend.ds',
    '/reward/alreadyInvitedFriend.ds',
    '/reward/invitedFriendList.ds',
    '/reward/giveMeGemRequest.ds',
    '/member/myFacebookFriendIds.ds',
    '/member/syncFacebookFriend.ds',
    '/member/acceptLife.ds',
    '/member/leaveMember.ds',
    '/member/lastWeekWiner.ds',
    '/member/migrationToFacebook.ds',
    '/member/agreeAgreement.ds',
    '/member/friendList.ds',
    '/member/myInventoryItem.ds',
    '/member/acceptLifeMail.ds',
    '/member/specialEvent.ds',
    '/game/sendLife.ds',
    '/game/sendLifeMail.ds',
    '/game/myLifeMailList.ds',
    '/game/myMailList.ds',
    '/game/abusingLog.ds',
    '/game/removeLifeMail.ds',
    '/game/acceptLifeMail.ds',
    '/push/sendPush.ds',
    '/push/sendFriendPassedNotification.ds',
    '/push/receiveFriendPassedNotification.ds',
    '/shop/sendGiftGoogleCashItem.ds',
    '/shop/errorReportingApple.ds',
    '/shop/buyAppleCashItem.ds',
    '/shop/appleCashItemList.ds',
    '/shop/errorReportingGoogle.ds',
    '/shop/buyGoogleCashItem.ds',
    '/shop/googleCashItemList.ds',
    '/shop/errorReporting.ds',
    '/shop/cashItemList.ds',
    '/shop/buyCashItem.ds',
    '/shop/buyGpCashItem.ds',
    '/shop/gpCashItemList.ds',
    '/shop/receivedGiftList.ds',
    '/shop/acceptGiftList.ds',
    '/shop/limitPetList.ds',
    '/shop/demoCharacterList.ds',
    '/shop/stuffList.ds',
    '/shop/sellStuff.ds',
    '/shop/upgradeTreasure.ds',
    '/shop/buyRandomBoostUsingLife.ds',
    '/shop/.ds',
];

for (const path of AUTH_STUB_PATHS) {
    router.post(path, libs.ApiClient.isVaildUser, Handler.asyncHandler(async (req, res) => complete(req, res)));
}

// migrationCheck was used before account migration and can be called before
// a normal member object exists.
router.post('/member/migrationCheck.ds', Handler.asyncHandler(async (req, res) => {
    return complete(req, res, { migration: false, available: false });
}));

// Very old builds occasionally sent this pair as bare numeric endpoints.
router.post('/5.ds', Handler.asyncHandler(async (req, res) => complete(req, res)));
router.post('/6.ds', Handler.asyncHandler(async (req, res) => complete(req, res)));

/**
 * Tolerate URL truncation caused by legacy fixed-length string buffers.
 * We only auto-route a truncated name when exactly one known 1.47 endpoint
 * is a prefix match; ambiguous prefixes are deliberately not guessed.
 */
const knownPaths = new Set([
    ...AUTH_STUB_PATHS,
    '/check/webServerCheck.ds',
    '/member/initMember.ds',
    '/member/defaultUserInfo.ds',
    '/member/defaultMemberInfo.ds',
    '/member/weeklyRank.ds',
    '/member/logout.ds',
    '/member/setReceiveKakaoMessage.ds',
    '/game/beforePlay.ds',
    '/game/afterPlay.ds',
    '/member/episodeDefaultMemberInfo.ds',
    '/member/episodeDefaultUserInfo.ds',
    '/member/friendInfo2.ds',
    '/member/migrationCheck.ds',
    '/5.ds',
    '/6.ds',
]);

router.post('*', Handler.asyncHandler(async (req, res, next) => {
    const normalized = String(req.path || '/').replace(/\/+/g, '/').toLowerCase();
    if (normalized.length < 8) {
        return next();
    }

    const candidates = [...knownPaths].filter(path => {
        const p = path.toLowerCase();
        return p.startsWith(normalized);
    });

    if (candidates.length !== 1) {
        return next();
    }

    // Resolve the canonical handler by forwarding through the internal
    // router. This keeps the alias table above as the single source of truth.
    req.url = candidates[0];
    return router.handle(req, res, next);
}));

export const legacy47 = router;
