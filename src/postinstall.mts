import { isGlobalInstall } from './install.mjs';
import { installBackends } from './runner.mjs';

try {
  if (isGlobalInstall()) installBackends();
} catch (error) {
  console.error(error && error.message ? error.message : error);
  process.exitCode = 1;
}
