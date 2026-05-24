import type { Router, Request, Response } from 'express';
import express from 'express';
import moment from 'moment';
import { performance } from 'perf_hooks';
import HTTP_STATUS from 'http-status-codes';
import { config } from '@config/config';

class HealthRoutes {
  private router: Router;

  constructor() {
    this.router = express.Router();
  }

  public root(): Router {
    this.router.get('/', (req: Request, res: Response) => {
      res.status(200).send('Hello, World!');
    });

    return this.router;
  }

  public health(): Router {
    this.router.get('/health', (req: Request, res: Response) => {
      res
        .status(HTTP_STATUS.OK)
        .send(
          `Health: Server instance is healthy with process id ${process.pid} on ${moment().format('LL')}`,
        );
    });

    return this.router;
  }

  public env(): Router {
    this.router.get('/env', (req: Request, res: Response) => {
      res
        .status(HTTP_STATUS.OK)
        .send(
          `This is the ${config.NODE_ENV} environment with process id ${process.pid} on ${moment().format('LL')}`,
        );
    });

    return this.router;
  }

  public fiboRoutes(): Router {
    this.router.get('/fibo/:number', (req: Request, res: Response) => {
      const number = parseInt(req.params.number as string, 10);
      const startTime = performance.now();
      const result = this.fibo(number);
      const endTime = performance.now();
      const executionTime = endTime - startTime;

      res
        .status(HTTP_STATUS.OK)
        .send(
          `Fibonacci of ${number} is ${result}. Execution time: ${executionTime.toFixed(2)} ms.`,
        );
    });

    return this.router;
  }

  private fibo(data: number): number {
    if (data < 2) {
      return 1;
    } else {
      return this.fibo(data - 2) + this.fibo(data - 1);
    }
  }
}

export const healthRoutes: HealthRoutes = new HealthRoutes();
