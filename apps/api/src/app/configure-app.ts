import { INestApplication, ValidationPipe } from '@nestjs/common';
import { GLOBAL_PREFIX } from './global-prefix';

/** Settings shared by the server and the HTTP tests. */
export function configureApp(app: INestApplication): void {
  app.setGlobalPrefix(GLOBAL_PREFIX);
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
}
