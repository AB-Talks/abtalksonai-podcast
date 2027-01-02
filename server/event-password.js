// Event passwords: salted scrypt, stored as "salt.hash".
import {randomBytes,scryptSync} from 'node:crypto';
import {sameHash} from './admin.js';

const hash=(password,salt)=>scryptSync(password,salt,32).toString('base64url');
export function hashPassword(password){const salt=randomBytes(16).toString('base64url');return `${salt}.${hash(password,salt)}`}
export function passwordMatches(password,stored){
  const [salt,expected]=String(stored??'').split('.');
  return !!salt&&!!expected&&sameHash(hash(String(password),salt),expected);
}
