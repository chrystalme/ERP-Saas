SET NOCOUNT ON;
SELECT 'EntryDate distribution' AS Label;
SELECT YEAR(EntryDate) AS Yr, MONTH(EntryDate) AS Mo, COUNT(*) AS Cnt
FROM erp.JournalEntries GROUP BY YEAR(EntryDate), MONTH(EntryDate) ORDER BY Yr, Mo;

SELECT 'Posted entries total' AS Label, COUNT(*) AS Cnt FROM erp.JournalEntries WHERE Status = 1;

SELECT 'Line side/type join sample' AS Label;
SELECT TOP 10 a.[Type], a.Code, jl.Side, jl.Amount
FROM erp.JournalLines jl
JOIN erp.Accounts a ON jl.AccountId = a.Id
JOIN erp.JournalEntries je ON jl.JournalEntryId = je.Id
WHERE je.Status = 1;

SELECT 'Aggregate check' AS Label;
SELECT
  YEAR(je.EntryDate) AS Yr, MONTH(je.EntryDate) AS Mo,
  SUM(CASE WHEN a.[Type] = 3 AND jl.Side = 1 THEN jl.Amount ELSE 0 END) AS Rev,
  SUM(CASE WHEN a.[Type] = 4 AND jl.Side = 0 THEN jl.Amount ELSE 0 END) AS Exp
FROM erp.JournalEntries je
JOIN erp.JournalLines jl ON je.Id = jl.JournalEntryId
JOIN erp.Accounts a ON jl.AccountId = a.Id
WHERE je.TenantId = '11111111-1111-1111-1111-111111111111' AND je.Status = 1
GROUP BY YEAR(je.EntryDate), MONTH(je.EntryDate) ORDER BY Yr, Mo;
