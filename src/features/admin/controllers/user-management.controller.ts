import { ResponseHandler } from '@global/helpers/response.handler';
import { userService } from '@service/db/user.service';
import { catchAsync } from '@global/decorators/catch-async';
import { zodValidation } from '@global/decorators/zod-validation';
import { prisma } from '@config/db';
import type { Request, Response } from 'express';
import { BadRequestError, NotFoundError } from '@global/helpers/error-handler';
import { updateUserStatusSchema } from '@feature/admin/schemas/user-status.schema';

export class UserManagementController {
  private resolveUserId(req: Request): string {
    const { id } = req.params;

    if (Array.isArray(id) || !id) {
      throw new BadRequestError('User id is required');
    }

    return id;
  }

  @catchAsync()
  public async getAllUsers(req: Request, res: Response): Promise<Response> {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Number(req.query.limit) || 10);
    const q = (req.query.q as string) || '';
    const status = (req.query.status as string) || '';

    const where: any = {};
    if (q) {
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
      ];
    }

    if (status) {
      if (status === 'active') where.isActive = true;
      else if (status === 'inactive') where.isActive = false;
    }

    const total = await prisma.user.count({ where });
    const users = await prisma.user.findMany({
      where,
      skip: (page - 1) * limit,
      take: limit,
      orderBy: { createdAt: 'desc' },
      omit: { password: true },
    });

    const totalPages = Math.max(1, Math.ceil(total / limit));

    return ResponseHandler.success(res, {
      message: 'Users fetched successfully',
      data: users,
      meta: { page, limit, total, totalPages },
    });
  }

  @catchAsync()
  public async getUserById(req: Request, res: Response): Promise<Response> {
    const id = this.resolveUserId(req);

    const user = await userService.getUserById(id);
    if (!user) throw new NotFoundError('User not found');

    return ResponseHandler.success(res, { message: 'User fetched', data: user });
  }

  @catchAsync()
  @zodValidation(updateUserStatusSchema)
  public async updateUser(req: Request, res: Response): Promise<Response> {
    const id = this.resolveUserId(req);

    const { status } = req.body as { status: string };

    const isActive = status === 'active';

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive },
      include: { subscription: true, profile: true },
      omit: { password: true },
    });

    return ResponseHandler.updated(res, { message: 'User status updated', data: updated });
  }

  @catchAsync()
  public async deleteUser(req: Request, res: Response): Promise<Response> {
    const id = this.resolveUserId(req);

    await prisma.$transaction([
      prisma.otpCode.deleteMany({ where: { userId: id } }),
      prisma.user.delete({ where: { id } }),
    ]);

    return ResponseHandler.deleted(res, { message: 'User deleted' });
  }
}
