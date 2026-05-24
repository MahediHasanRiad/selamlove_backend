import { ResponseHandler } from '@global/helpers/response.handler';
import type { Request, Response } from 'express';

const REPORT_REASONS = [
  {
    value: 'SPAM',
    label: 'Spam or unwanted promotional content',
  },
  {
    value: 'HARASSMENT',
    label: 'Harassment, bullying, or abusive behavior',
  },
  {
    value: 'FAKE_PROFILE',
    label: 'Fake profile or impersonating someone',
  },
  {
    value: 'INAPPROPRIATE_CONTENT',
    label: 'Inappropriate or offensive content',
  },
  {
    value: 'UNDERAGE',
    label: 'User appears to be under the required age',
  },
  {
    value: 'OTHER',
    label: 'Other (please provide more details)',
  },
] as const;

export class GetReportReasonsController {
  public execute(_req: Request, res: Response): Response {
    return ResponseHandler.success(res, {
      message: 'Report reasons fetched',
      data: REPORT_REASONS,
    });
  }
}
