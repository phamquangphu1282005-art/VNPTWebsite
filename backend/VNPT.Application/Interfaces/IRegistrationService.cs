using VNPT.Application.DTOs;

namespace VNPT.Application.Interfaces;

public interface IRegistrationService
{
    Task<int> CreateRegistrationAsync(
        CreateRegistrationRequestDto request
    );
}