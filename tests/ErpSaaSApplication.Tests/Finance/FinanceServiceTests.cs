using ErpSaaSApplication.Finance;
using ErpSaaSApplication.Finance.Dtos;
using ErpSaaSDomain.Finance;
using Moq;
using Xunit;

namespace ErpSaaSApplication.Tests.Finance;

public class FinanceServiceTests
{
    private readonly Mock<IAccountRepository> _accounts = new();
    private readonly Mock<IJournalEntryRepository> _entries = new();
    private readonly Mock<IInvoiceRepository> _invoices = new();
    private readonly FinanceService _svc;
    private static readonly Guid Tenant = Guid.NewGuid();

    public FinanceServiceTests() => _svc = new FinanceService(_accounts.Object, _entries.Object, _invoices.Object);

    [Fact]
    public async Task CreateAccountAsync_rejects_duplicate_code()
    {
        _accounts.Setup(r => r.GetByCodeAsync(Tenant, "1000", It.IsAny<CancellationToken>()))
            .ReturnsAsync(new Account(Tenant, "1000", "Cash", AccountType.Asset));

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _svc.CreateAccountAsync(Tenant, "1000", "Cash", AccountType.Asset));
    }

    [Fact]
    public async Task PostJournalEntryAsync_rejects_unbalanced_entry()
    {
        var asset = new Account(Tenant, "1000", "Cash", AccountType.Asset);
        var ap = new Account(Tenant, "2000", "AP", AccountType.Liability);
        _accounts.Setup(r => r.GetByIdAsync(asset.Id, Tenant, It.IsAny<CancellationToken>())).ReturnsAsync(asset);
        _accounts.Setup(r => r.GetByIdAsync(ap.Id, Tenant, It.IsAny<CancellationToken>())).ReturnsAsync(ap);

        var lines = new List<JournalLineDto>
        {
            new(asset.Id, 100m, "Debit"),
            new(ap.Id, 50m, "Credit") // unbalanced
        };

        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            _svc.PostJournalEntryAsync(Tenant, "REF-1", "desc", lines));
    }

    [Fact]
    public async Task PostJournalEntryAsync_accepts_balanced_entry_and_posts()
    {
        var asset = new Account(Tenant, "1000", "Cash", AccountType.Asset);
        var ap = new Account(Tenant, "2000", "AP", AccountType.Liability);
        _accounts.Setup(r => r.GetByIdAsync(asset.Id, Tenant, It.IsAny<CancellationToken>())).ReturnsAsync(asset);
        _accounts.Setup(r => r.GetByIdAsync(ap.Id, Tenant, It.IsAny<CancellationToken>())).ReturnsAsync(ap);
        JournalEntry? saved = null;
        _entries.Setup(r => r.AddAsync(It.IsAny<JournalEntry>(), It.IsAny<CancellationToken>()))
            .Callback<JournalEntry, CancellationToken>((e, _) => saved = e).Returns(Task.CompletedTask);

        var lines = new List<JournalLineDto>
        {
            new(asset.Id, 100m, "Debit"),
            new(ap.Id, 100m, "Credit")
        };

        var result = await _svc.PostJournalEntryAsync(Tenant, "REF-1", "desc", lines);

        Assert.NotNull(saved);
        Assert.Equal(JournalStatus.Posted, saved!.Status);
        Assert.Equal(JournalStatus.Posted, result.Status);
    }

    [Fact]
    public async Task CreateInvoiceAsync_rejects_non_positive_amount()
    {
        await Assert.ThrowsAsync<ArgumentOutOfRangeException>(() =>
            _svc.CreateInvoiceAsync(Tenant, "INV-1", 0m));
    }
}
