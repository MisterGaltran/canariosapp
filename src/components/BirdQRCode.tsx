import React from 'react';
import QRCode from 'react-native-qrcode-svg';
import { ID } from '../types/common';

export const DEEP_LINK_PREFIX = 'canariosapp://bird/';

export function buildBirdDeepLink(birdId: ID): string {
  return `${DEEP_LINK_PREFIX}${birdId}`;
}

interface Props {
  birdId: ID;
  size?: number;
}

export function BirdQRCode({ birdId, size = 160 }: Props) {
  return <QRCode value={buildBirdDeepLink(birdId)} size={size} />;
}
