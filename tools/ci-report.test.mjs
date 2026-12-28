import test from 'node:test';
import assert from 'node:assert/strict';
import {requirePassingReport} from './ci-report.mjs';

const passing=()=>({success:true,numTotalTests:1,numPassedTests:1,numFailedTests:0,numPendingTests:0,numTodoTests:0,testResults:[{assertionResults:[{status:'passed'}]}]});
test('only complete nonempty reports pass',()=>{assert.equal(requirePassingReport(passing()).tests,1);});
test('skips, failures, todo and empty reports fail closed',()=>{
  for(const change of [{success:false},{numTotalTests:0},{numFailedTests:1},{numPendingTests:1},{numTodoTests:1},{testResults:[]}])assert.throws(()=>requirePassingReport({...passing(),...change}));
});
test('aggregate success cannot hide incomplete or skipped assertions',()=>{
  for(const assertions of [[],[{status:'pending'}],[{status:'skipped'}],[{status:'failed'}]])assert.throws(()=>requirePassingReport({...passing(),testResults:[{assertionResults:assertions}]}));
});
