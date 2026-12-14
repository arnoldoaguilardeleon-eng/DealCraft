function readPort(value: string | undefined): number {
  if (value === undefined || value === "") return 3001;
  const port = Number(value);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error(`PORT inválido: "${value}"`);
  }
  return port;
}

export const env = { port: readPort(process.env.PORT) };
