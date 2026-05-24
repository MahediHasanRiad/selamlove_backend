import { catchAsync } from '@global/decorators/catch-async';
import { NotAuthorizedError } from '@global/helpers/error-handler';
import { ResponseHandler } from '@global/helpers/response.handler';
import { discoveryService } from '@service/db/discovery.service';
import type { Ethnicity, Gender } from '@root/generated/prisma';
import type { Request, Response } from 'express';

export class GetDiscoveryFeedController {
  @catchAsync()
  public async execute(req: Request, res: Response): Promise<Response> {
    if (!req.user?.id) throw new NotAuthorizedError('User not authenticated');

    const cursor = typeof req.query['cursor'] === 'string' ? req.query['cursor'] : undefined;
    const limit = Math.min(Number(req.query['limit'] ?? 20), 50);

    const filters = {
      prefAgeMin: req.query['ageMin'] ? Number(req.query['ageMin']) : undefined,
      prefAgeMax: req.query['ageMax'] ? Number(req.query['ageMax']) : undefined,
      prefGenders: req.query['gender']
        ? (String(req.query['gender']).toUpperCase() as Gender)
        : undefined,
      prefEthnicities: req.query['heritage']
        ? (String(req.query['heritage']).toUpperCase() as Ethnicity)
        : undefined,
      prefCountries: req.query['country'] ? String(req.query['country']) : undefined,
      prefOnlyVerified: req.query['onlyVerified'] === 'true',
    };

    const { profiles, nextCursor } = await discoveryService.getDiscoveryFeed(
      req.user.id,
      filters,
      cursor,
      limit,
    );

    return ResponseHandler.success(res, {
      message: 'Discovery feed fetched successfully',
      data: { profiles, nextCursor },
    });
  }
}
