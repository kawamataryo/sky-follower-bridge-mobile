import { AtpAgent } from "@atproto/api";
import type { AppBskyActorDefs } from "@atproto/api";

interface CreateAgentParams {
  identifier: string;
  password: string;
  service: string;
  authFactorToken?: string;
}

export class BskyMobileClient {
  agent: AtpAgent;

  constructor(agent: AtpAgent) {
    this.agent = agent;
  }

  static async createAgent(
    _params: CreateAgentParams,
  ): Promise<BskyMobileClient> {
    throw new Error("Not implemented — Phase 2");
  }

  static async restoreSession(): Promise<BskyMobileClient | null> {
    throw new Error("Not implemented — Phase 2");
  }

  async searchUser({
    term,
    limit,
  }: {
    term: string;
    limit: number;
  }): Promise<AppBskyActorDefs.ProfileView[]> {
    const result = await this.agent.searchActors({
      q: term,
      limit,
    });
    return result.data.actors;
  }

  async follow(subjectDid: string) {
    return await this.agent.follow(subjectDid);
  }

  async unfollow(followUri: string) {
    return await this.agent.deleteFollow(followUri);
  }
}
