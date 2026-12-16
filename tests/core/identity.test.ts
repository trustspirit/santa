import { beforeEach, describe, expect, it } from 'vitest';
import { clearIdentity, isCompleteIdentity, loadSavedIdentity, saveIdentity, toRpcArgs } from '../../src/core/identity';

describe('toRpcArgs', () => {
  it('canonicalizes ward, trims name and normalizes phone', () => {
    expect(toRpcArgs({ stakeId: 'seoul-south', ward: 'Gangnam 1st Ward', name: ' 김철수 ', phone: '+82 10-1234-5678' })).toEqual({
      p_stake: 'seoul-south', p_ward: '강남1 와드', p_name: '김철수', p_phone: '01012345678',
    });
  });
});

describe('saved identity', () => {
  beforeEach(() => localStorage.clear());
  it('round-trips through localStorage', () => {
    const i = { stakeId: 'jeju', ward: '제주 지부', name: '홍길동', phone: '010-1111-2222' };
    saveIdentity(i);
    expect(loadSavedIdentity()).toEqual(i);
    clearIdentity();
    expect(loadSavedIdentity()).toBeNull();
  });
  it('ignores corrupt data', () => {
    localStorage.setItem('santa.identity', '{bad');
    expect(loadSavedIdentity()).toBeNull();
  });
});

describe('isCompleteIdentity', () => {
  it('requires every field and a valid phone', () => {
    expect(isCompleteIdentity({ stakeId: 'jeju', ward: '제주 지부', name: '홍', phone: '010-1111-2222' })).toBe(true);
    expect(isCompleteIdentity({ stakeId: '', ward: '제주 지부', name: '홍', phone: '010-1111-2222' })).toBe(false);
    expect(isCompleteIdentity({ stakeId: 'jeju', ward: '제주 지부', name: '홍', phone: '010-1111' })).toBe(false);
  });
});
