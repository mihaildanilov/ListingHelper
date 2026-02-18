import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { App } from 'supertest/types';
import { HealthController } from './../src/health/health.controller';
import { PrismaService } from './../src/config/prisma.service';

describe('HealthController (e2e)', () => {
  let app: INestApplication<App>;
  const prismaService = {
    $queryRaw: jest.fn(),
  };

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [HealthController],
      providers: [{ provide: PrismaService, useValue: prismaService }],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    jest.clearAllMocks();
  });

  it('/health (GET) returns ok when database query succeeds', async () => {
    prismaService.$queryRaw.mockResolvedValue([1]);

    await request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect((response) => {
        expect(response.body.status).toBe('ok');
        expect(response.body.database).toBe('ok');
      });
  });

  it('/health (GET) returns 503 when database query fails', async () => {
    prismaService.$queryRaw.mockRejectedValue(new Error('db down'));

    await request(app.getHttpServer())
      .get('/health')
      .expect(503)
      .expect((response) => {
        expect(response.body.statusCode).toBe(503);
        expect(response.body.message.status).toBe('error');
      });
  });
});
