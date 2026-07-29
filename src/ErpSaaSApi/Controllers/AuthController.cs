using ErpSaaSApi.Auth;
using ErpSaaSPersistence.Auth;
using Microsoft.AspNetCore.Mvc;

namespace ErpSaaSApi.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController : ControllerBase
{
    private readonly IAuthStore _auth;
    private readonly JwtService _jwt;

    public AuthController(IAuthStore auth, JwtService jwt)
    {
        _auth = auth;
        _jwt = jwt;
    }

    public record RegisterRequest(
        string Email,
        string Password,
        string ConfirmPassword,
        // Business entity (KYC)
        string LegalEntityName,
        string EntityType,
        string RegistrationNumber,
        string CountryOfIncorp,
        string RegisteredAddress,
        DateOnly? EstablishedDate,
        // Authorized representative (KYC)
        string RepFullName,
        string RepPhone,
        string RepIdType,
        string RepIdNumber,
        bool IsPep,
        bool AcceptedTerms);

    public record LoginRequest(string Email, string Password);
    public record TokenResponse(string Token, Guid TenantId, string Email, string Role, Guid? EmployeeId);

    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterRequest req, CancellationToken ct)
    {
        // Server-side validation — generic messages (no internal detail leakage).
        if (string.IsNullOrWhiteSpace(req.Email) || !IsValidEmail(req.Email))
            return BadRequest(new { error = "A valid email is required." });
        if (string.IsNullOrWhiteSpace(req.Password) || req.Password.Length < 8)
            return BadRequest(new { error = "Password must be at least 8 characters." });
        if (req.Password != req.ConfirmPassword)
            return BadRequest(new { error = "Passwords do not match." });
        if (string.IsNullOrWhiteSpace(req.LegalEntityName) ||
            string.IsNullOrWhiteSpace(req.RegistrationNumber) ||
            string.IsNullOrWhiteSpace(req.CountryOfIncorp) ||
            string.IsNullOrWhiteSpace(req.RegisteredAddress) ||
            string.IsNullOrWhiteSpace(req.RepFullName) ||
            string.IsNullOrWhiteSpace(req.RepPhone) ||
            string.IsNullOrWhiteSpace(req.RepIdType) ||
            string.IsNullOrWhiteSpace(req.RepIdNumber))
            return BadRequest(new { error = "All KYC fields are required." });
        if (!req.AcceptedTerms)
            return BadRequest(new { error = "You must accept the terms to register." });

        var kyc = new KycInput(
            LegalEntityName: req.LegalEntityName.Trim(),
            EntityType: req.EntityType,
            RegistrationNumber: req.RegistrationNumber.Trim(),
            CountryOfIncorp: req.CountryOfIncorp.Trim().ToUpperInvariant(),
            RegisteredAddress: req.RegisteredAddress.Trim(),
            EstablishedDate: req.EstablishedDate,
            RepFullName: req.RepFullName.Trim(),
            RepEmail: req.Email.Trim(),
            RepPhone: req.RepPhone.Trim(),
            RepIdType: req.RepIdType,
            RepIdNumber: req.RepIdNumber.Trim(),
            IsPep: req.IsPep,
            AcceptedTerms: req.AcceptedTerms);

        (Guid userId, Guid tenantId, string email, string role, Guid? employeeId) record;
        try
        {
            record = await _auth.RegisterAsync(req.Email.Trim(), req.Password, kyc);
        }
        catch (InvalidOperationException)
        {
            return Conflict(new { error = "An account with this email already exists." });
        }

        var token = _jwt.CreateToken(record.userId, record.tenantId, record.email, record.role, record.employeeId);
        return Ok(new TokenResponse(token, record.tenantId, record.email, record.role, record.employeeId));
    }

    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest req, CancellationToken ct)
    {
        var record = await _auth.ValidateLoginAsync(req.Email, req.Password);
        if (record is null)
            return Unauthorized(new { error = "Invalid credentials." });

        var token = _jwt.CreateToken(record.Value.userId, record.Value.tenantId, record.Value.username, record.Value.role, record.Value.employeeId);
        return Ok(new TokenResponse(token, record.Value.tenantId, record.Value.username, record.Value.role, record.Value.employeeId));
    }

    private static bool IsValidEmail(string email)
    {
        try
        {
            var addr = new System.Net.Mail.MailAddress(email);
            return addr.Address == email;
        }
        catch
        {
            return false;
        }
    }
}
