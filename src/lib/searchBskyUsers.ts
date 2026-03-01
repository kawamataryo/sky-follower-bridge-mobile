import { isSimilarUser, isImpersonationUser } from "./bskyHelpers";
import { debugLog, isOneSymbol } from "./utils";
import type { CrawledUserInfo } from "../types";
import type { BskyMobileClient } from "./bskyClient";

export const searchBskyUser = async ({
  client,
  userData,
}: {
  client: BskyMobileClient;
  userData: CrawledUserInfo;
}) => {
  const searchTerms = [
    userData.accountName,
    ...(userData.bskyHandleInDescription
      ? [userData.bskyHandleInDescription]
      : []),
    userData.displayName,
  ].filter(Boolean);
  const uniqueSearchTerms = new Set(searchTerms);
  debugLog("uniqueSearchTerms", uniqueSearchTerms);

  for (const term of uniqueSearchTerms) {
    if (!term || isOneSymbol(term)) {
      continue;
    }
    try {
      const searchResults = await client.searchUser({
        term,
        limit: 3,
      });

      for (const searchResult of searchResults) {
        if (isImpersonationUser(searchResult)) {
          continue;
        }

        const { isSimilar: isUserFound, type } = isSimilarUser(
          {
            bskyHandleInDescription: userData.bskyHandleInDescription,
            accountName: userData.accountName,
            accountNameRemoveUnderscore: userData.accountNameRemoveUnderscore,
            accountNameReplaceUnderscore: userData.accountNameReplaceUnderscore,
            displayName: userData.displayName,
          },
          searchResult,
        );

        if (isUserFound) {
          return {
            bskyProfile: searchResult,
            matchType: type,
          };
        }
      }
    } catch (e) {
      console.error(e);
    }
  }

  return null;
};
