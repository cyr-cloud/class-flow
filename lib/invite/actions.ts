'use server';
import type { MyInvite } from './model';
import { readMyInvite } from './store';

/** 마을의 「친구 초대」 창이 열릴 때 읽는다 */
export async function loadMyInvite(): Promise<MyInvite | null> { return readMyInvite(); }
