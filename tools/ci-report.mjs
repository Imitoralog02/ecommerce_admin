export function requirePassingReport(report){
  const total=report.numTotalTests;
  if(report.success!==true || !Number.isInteger(total) || total<1 ||
     report.numPassedTests!==total || report.numFailedTests!==0 ||
     report.numPendingTests!==0 || (report.numTodoTests??0)!==0 ||
     !Array.isArray(report.testResults) || !report.testResults.length){
    throw Error('CI requires a nonempty report with zero failed/skipped/todo tests');
  }
  const assertions=report.testResults.flatMap(result=>result.assertionResults??[]);
  if(assertions.length!==total || assertions.some(result=>result.status!=='passed')){
    throw Error('Missing, skipped or incomplete CI assertions');
  }
  return {tests:total,files:report.testResults.length,skipped:0,failures:0};
}
