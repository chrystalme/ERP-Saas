namespace ErpSaaSApplication.Finance.Dtos;

public record AccountDto(Guid Id, string Code, string Name, string Type);
public record CreateAccountDto(string Code, string Name, string Type);
public record JournalLineDto(Guid AccountId, decimal Amount, string Side);
public record CreateJournalEntryDto(string Reference, string Description, List<JournalLineDto> Lines);
public record JournalEntryDto(Guid Id, string Reference, string Description, string Status, decimal TotalDebits, decimal TotalCredits);
public record InvoiceDto(Guid Id, string InvoiceNumber, decimal Amount, string Status);
public record CreateInvoiceDto(string InvoiceNumber, decimal Amount, Guid? PartyId);
