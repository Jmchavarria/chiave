export abstract class TokenHasherPort {
  abstract hash(token: string): string;
}
