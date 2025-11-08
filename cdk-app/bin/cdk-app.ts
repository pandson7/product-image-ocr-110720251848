#!/usr/bin/env node
import 'source-map-support/register';
import * as cdk from 'aws-cdk-lib';
import { ProductImageOcrStack110720251848 } from '../lib/cdk-app-stack';

const app = new cdk.App();
new ProductImageOcrStack110720251848(app, 'ProductImageOcrStack110720251848', {
  env: { account: process.env.CDK_DEFAULT_ACCOUNT, region: process.env.CDK_DEFAULT_REGION },
});
