
using Microsoft.EntityFrameworkCore;
using VNPT.Domain.Entities.Customers;
using VNPT.Domain.Entities.Employees;
using VNPT.Domain.Entities.Identity;
using VNPT.Domain.Entities.Registrations;
using VNPT.Domain.Entities.Services;
using VNPT.Domain.Entities.Locations;
using VNPT.Domain.Entities.Posts;
using VNPT.Domain.Enums;
using VNPT.Domain.Entities.Consultations;
using VNPT.Domain.Entities.Chats;
using VNPT.Domain.Entities.Subscriptions;
namespace VNPT.Infrastructure.Data;

public class ApplicationDbContext : DbContext
{
    public ApplicationDbContext(
        DbContextOptions<ApplicationDbContext> options)
        : base(options)
    {
    }

    public DbSet<ConsultationRequest> ConsultationRequests
        => Set<ConsultationRequest>();

    public DbSet<ChatConversation> ChatConversations
        => Set<ChatConversation>();

    public DbSet<ChatMessage> ChatMessages
        => Set<ChatMessage>();

    public DbSet<ChatLead> ChatLeads
        => Set<ChatLead>();

    public DbSet<Role> Roles => Set<Role>();
    public DbSet<StaffAccount> StaffAccounts => Set<StaffAccount>();
    public DbSet<Employee> Employees => Set<Employee>();

    public DbSet<Customer> Customers => Set<Customer>();
    public DbSet<CustomerAccount> CustomerAccounts => Set<CustomerAccount>();

    public DbSet<Location> Locations => Set<Location>();

    public DbSet<Service> Services => Set<Service>();
    public DbSet<ServicePackage> ServicePackages => Set<ServicePackage>();
    public DbSet<ServicePackageDurationOption> ServicePackageDurationOptions
    => Set<ServicePackageDurationOption>();

    public DbSet<RegistrationRequest> RegistrationRequests
        => Set<RegistrationRequest>();

    public DbSet<RegistrationHistory> RegistrationHistories
        => Set<RegistrationHistory>();
    public DbSet<Subscription> Subscriptions => Set<Subscription>();

    public DbSet<SubscriptionContactHistory> SubscriptionContactHistories
        => Set<SubscriptionContactHistory>();
    public DbSet<Post> Posts => Set<Post>();
    public DbSet<PostHistory> PostHistories => Set<PostHistory>();
    public DbSet<PostImage> PostImages => Set<PostImage>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        ConfigureSubscriptions(modelBuilder);
        ConfigureIdentity(modelBuilder);
        ConfigureEmployees(modelBuilder);
        ConfigureCustomers(modelBuilder);
        ConfigureLocations(modelBuilder);
        ConfigureServices(modelBuilder);
        ConfigureRegistrations(modelBuilder);
        ConfigureChats(modelBuilder);
        ConfigureConsultations(modelBuilder);
        ConfigurePosts(modelBuilder);
    }

    private static void ConfigureIdentity(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Role>(entity =>
        {
            entity.ToTable("Roles");
            entity.HasKey(x => x.RoleId);

            entity.Property(x => x.RoleCode)
                .HasMaxLength(50)
                .IsRequired();

            entity.Property(x => x.RoleName)
                .HasMaxLength(100)
                .IsRequired();

            entity.Property(x => x.Description)
                .HasMaxLength(500);

            entity.HasIndex(x => x.RoleCode)
                .IsUnique();
        });

        modelBuilder.Entity<StaffAccount>(entity =>
        {
            entity.ToTable("StaffAccounts");
            entity.HasKey(x => x.StaffAccountId);

            entity.Property(x => x.Username)
                .HasMaxLength(100)
                .IsRequired();

            entity.Property(x => x.PasswordHash)
                .HasMaxLength(500)
                .IsRequired();

            entity.Property(x => x.FullName)
                .HasMaxLength(150)
                .IsRequired();

            entity.Property(x => x.Email)
                .HasMaxLength(150)
                .IsRequired();

            entity.Property(x => x.PhoneNumber)
                .HasMaxLength(20)
                .IsRequired();

            entity.HasIndex(x => x.Username)
                .IsUnique();

            entity.HasOne(x => x.Role)
                .WithMany(x => x.StaffAccounts)
                .HasForeignKey(x => x.RoleId)
                .OnDelete(DeleteBehavior.Restrict);
        });
    }

    private static void ConfigureEmployees(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Employee>(entity =>
        {
            entity.ToTable("Employees");
            entity.HasKey(x => x.EmployeeId);

            entity.Property(x => x.EmployeeCode)
                .HasMaxLength(30)
                .IsRequired();

            entity.Property(x => x.FullName)
                .HasMaxLength(150)
                .IsRequired();

            entity.Property(x => x.Email)
                .HasMaxLength(150);

            entity.Property(x => x.PhoneNumber)
                .HasMaxLength(20);

            entity.Property(x => x.Address)
                .HasMaxLength(300);

            entity.HasIndex(x => x.EmployeeCode)
                .IsUnique();

            entity.HasIndex(x => x.StaffAccountId)
                .IsUnique();

            entity.HasOne(x => x.StaffAccount)
                .WithOne(x => x.Employee)
                .HasForeignKey<Employee>(x => x.StaffAccountId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }

    private static void ConfigureCustomers(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Customer>(entity =>
        {
            entity.ToTable("Customers");
            entity.HasKey(x => x.CustomerId);

            entity.Property(x => x.CustomerCode)
                .HasMaxLength(30)
                .IsRequired();

            entity.Property(x => x.FullName)
                .HasMaxLength(150)
                .IsRequired();

            entity.Property(x => x.PhoneNumber)
                .HasMaxLength(20)
                .IsRequired();

            entity.Property(x => x.Email)
                .HasMaxLength(150);

            entity.Property(x => x.IdentityNumber)
                .HasMaxLength(30);

            entity.Property(x => x.Address)
                .HasMaxLength(300);

            entity.Property(x => x.Province)
                .HasMaxLength(100);

            entity.Property(x => x.District)
                .HasMaxLength(100);

            entity.Property(x => x.Ward)
                .HasMaxLength(100);

            entity.HasIndex(x => x.CustomerCode)
                .IsUnique();

            entity.HasIndex(x => x.PhoneNumber);
        });

        modelBuilder.Entity<CustomerAccount>(entity =>
        {
            entity.ToTable("CustomerAccounts");
            entity.HasKey(x => x.CustomerAccountId);

            entity.Property(x => x.Username)
                .HasMaxLength(100)
                .IsRequired();

            entity.Property(x => x.PasswordHash)
                .HasMaxLength(500)
                .IsRequired();

            entity.HasIndex(x => x.Username)
                .IsUnique();

            entity.HasIndex(x => x.CustomerId)
                .IsUnique();

            entity.HasOne(x => x.Customer)
                .WithOne(x => x.CustomerAccount)
                .HasForeignKey<CustomerAccount>(x => x.CustomerId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }

    private static void ConfigureLocations(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Location>(entity =>
        {
            entity.ToTable("Locations");
            entity.HasKey(x => x.LocationId);

            entity.Property(x => x.LocationCode)
                .HasMaxLength(30)
                .IsRequired();

            entity.Property(x => x.LocationName)
                .HasMaxLength(200)
                .IsRequired();

            entity.Property(x => x.Province)
                .HasMaxLength(100)
                .IsRequired();

            entity.Property(x => x.District)
                .HasMaxLength(100);

            entity.Property(x => x.Ward)
                .HasMaxLength(100);

            entity.Property(x => x.Address)
                .HasMaxLength(500)
                .IsRequired();

            entity.Property(x => x.PhoneNumber)
                .HasMaxLength(20);

            entity.Property(x => x.Email)
                .HasMaxLength(150);

            entity.Property(x => x.OpeningHours)
                .HasMaxLength(200);

            entity.Property(x => x.Latitude)
                .HasPrecision(10, 7);

            entity.Property(x => x.Longitude)
                .HasPrecision(10, 7);

            entity.HasIndex(x => x.LocationCode)
                .IsUnique();

            entity.HasIndex(x => x.Province);
            entity.HasIndex(x => new { x.Province, x.District, x.Ward });
        });
    }

    private static void ConfigureServices(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Service>(entity =>
        {
            entity.ToTable("Services");
            entity.HasKey(x => x.ServiceId);

            entity.Property(x => x.ServiceCode)
                .HasMaxLength(50)
                .IsRequired();

            entity.Property(x => x.ServiceName)
                .HasMaxLength(200)
                .IsRequired();

            entity.Property(x => x.Slug)
                .HasMaxLength(200)
                .IsRequired();

            entity.Property(x => x.ShortDescription)
                .HasMaxLength(500);

            entity.Property(x => x.Description)
                .HasMaxLength(4000);

            entity.Property(x => x.ThumbnailUrl)
                .HasMaxLength(500);

            entity.HasIndex(x => x.ServiceCode)
                .IsUnique();

            entity.HasIndex(x => x.Slug)
                .IsUnique();
        });

        modelBuilder.Entity<ServicePackage>(entity =>
        {
            entity.ToTable("ServicePackages");
            entity.HasKey(x => x.ServicePackageId);

            entity.Property(x => x.PackageCode)
                .HasMaxLength(50)
                .IsRequired();

            entity.Property(x => x.PackageName)
                .HasMaxLength(200)
                .IsRequired();

            entity.Property(x => x.Description)
                .HasMaxLength(2000);

            entity.Property(x => x.ThumbnailUrl)
                .HasMaxLength(500);

            entity.Property(x => x.Price)
                .HasPrecision(18, 2);
            entity.Property(x => x.DataAllowance)
                .HasPrecision(18, 2);

            entity.Property(x => x.InstallationFee)
                .HasPrecision(18, 2);

            entity.Property(x => x.BillingCycle)
                .HasMaxLength(30)
                .IsRequired();

            entity.Property(x => x.SpeedDescription)
                .HasMaxLength(200);

            entity.HasIndex(x => x.PackageCode)
                .IsUnique();

            entity.HasOne(x => x.Service)
                .WithMany(x => x.Packages)
                .HasForeignKey(x => x.ServiceId)
                .OnDelete(DeleteBehavior.Restrict);
        });
        modelBuilder.Entity<ServicePackageDurationOption>(entity =>
{
    entity.ToTable("ServicePackageDurationOptions");

    entity.HasKey(x => x.ServicePackageDurationOptionId);

    entity.Property(x => x.DurationMonths)
        .IsRequired();

    entity.Property(x => x.Price)
        .HasPrecision(18, 2)
        .IsRequired();

    entity.Property(x => x.IsActive)
        .HasDefaultValue(true);

    entity.HasIndex(x => new
    {
        x.ServicePackageId,
        x.DurationMonths
    })
    .IsUnique();

    entity.HasOne(x => x.ServicePackage)
        .WithMany(x => x.DurationOptions)
        .HasForeignKey(x => x.ServicePackageId)
        .OnDelete(DeleteBehavior.Cascade);
});
    }

    private static void ConfigureRegistrations(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<RegistrationRequest>(entity =>
        {
            entity.ToTable("RegistrationRequests");
            entity.HasKey(x => x.RegistrationRequestId);

            entity.Property(x => x.RequestCode)
                .HasMaxLength(30)
                .IsRequired();

            entity.Property(x => x.InstallationAddress)
                .HasMaxLength(500);

            entity.Property(x => x.CustomerNote)
                .HasMaxLength(2000);
            entity.Property(x => x.PackagePriceSnapshot)
.HasPrecision(18, 2);

            entity.Property(x => x.Status)
                .HasConversion<string>()
                .HasMaxLength(30);

            entity.Property(x => x.InstallationStatus)
                .HasConversion<string>()
                .HasMaxLength(30)
                .HasDefaultValue(InstallationStatus.NotScheduled)
                .HasSentinel(InstallationStatus.NotScheduled);

            entity.Property(x => x.InstallationResult)
                .HasMaxLength(2000);

            entity.Property(x => x.FailureReason)
                .HasMaxLength(1000);

            entity.HasIndex(x => x.RequestCode)
                .IsUnique();

            entity.HasIndex(x => x.AssignedEmployeeId);
            entity.HasIndex(x => x.AssignedTechnicianId);

            entity.HasOne(x => x.Customer)
                .WithMany()
                .HasForeignKey(x => x.CustomerId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Service)
                .WithMany()
                .HasForeignKey(x => x.ServiceId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.ServicePackage)
                .WithMany()
                .HasForeignKey(x => x.ServicePackageId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.AssignedEmployee)
                .WithMany()
                .HasForeignKey(x => x.AssignedEmployeeId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.AssignedTechnician)
                .WithMany()
                .HasForeignKey(x => x.AssignedTechnicianId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<RegistrationHistory>(entity =>
        {
            entity.ToTable("RegistrationHistories");
            entity.HasKey(x => x.RegistrationHistoryId);

            entity.Property(x => x.PreviousStatus)
                .HasConversion<string>()
                .HasMaxLength(30);

            entity.Property(x => x.NewStatus)
                .HasConversion<string>()
                .HasMaxLength(30);

            entity.Property(x => x.Note)
                .HasMaxLength(1000);

            entity.Property(x => x.ChangedByName)
                .HasMaxLength(150);

            entity.HasOne(x => x.RegistrationRequest)
                .WithMany(x => x.Histories)
                .HasForeignKey(x => x.RegistrationRequestId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }

    private static void ConfigurePosts(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Post>(entity =>
        {
            entity.ToTable("Posts");
            entity.HasKey(x => x.PostId);

            entity.Property(x => x.Category)
                .HasMaxLength(20)
                .IsRequired();

            entity.Property(x => x.Title)
                .HasMaxLength(250)
                .IsRequired();

            entity.Property(x => x.Slug)
                .HasMaxLength(300)
                .IsRequired();

            entity.Property(x => x.ShortDescription)
                .HasMaxLength(1000);

            entity.Property(x => x.Content)
                .IsRequired();

            entity.Property(x => x.ThumbnailUrl)
                .HasMaxLength(1000);

            entity.Property(x => x.ApprovalStatus)
                .HasMaxLength(30)
                .HasDefaultValue("Draft")
                .IsRequired();

            entity.Property(x => x.ReviewNote)
                .HasMaxLength(2000);

            entity.HasIndex(x => x.Slug)
                .IsUnique();

            entity.HasIndex(x => new
            {
                x.Category,
                x.IsPublished,
                x.IsDeleted,
                x.PublishedAt
            });

            entity.HasIndex(x => x.ApprovalStatus);

            entity.HasOne<StaffAccount>()
                .WithMany()
                .HasForeignKey(x => x.AuthorStaffAccountId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne<StaffAccount>()
                .WithMany()
                .HasForeignKey(x => x.LastEditedByStaffAccountId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne<StaffAccount>()
                .WithMany()
                .HasForeignKey(x => x.ReviewedByStaffAccountId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne<StaffAccount>()
                .WithMany()
                .HasForeignKey(x => x.PublishedByStaffAccountId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasMany(x => x.Histories)
                .WithOne(x => x.Post)
                .HasForeignKey(x => x.PostId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasMany(x => x.Images)
                .WithOne(x => x.Post)
                .HasForeignKey(x => x.PostId)
                .OnDelete(DeleteBehavior.Cascade);
        });

        modelBuilder.Entity<PostHistory>(entity =>
        {
            entity.ToTable("PostHistories");

            entity.HasKey(x => x.PostHistoryId);

            entity.Property(x => x.Action)
                .HasMaxLength(50)
                .IsRequired();

            entity.Property(x => x.Description)
                .HasMaxLength(2000);


            entity.Property(x => x.OldStatus)
                .HasMaxLength(30);

            entity.Property(x => x.NewStatus)
                .HasMaxLength(30);

            entity.HasIndex(x => new
            {
                x.PostId,
                x.CreatedAt
            });

            entity.HasOne<StaffAccount>()
                .WithMany()
                .HasForeignKey(x => x.StaffAccountId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<PostImage>(entity =>
        {
            entity.ToTable("PostImages");

            entity.HasKey(x => x.PostImageId);

            entity.Property(x => x.ImageUrl)
                .HasMaxLength(1000)
                .IsRequired();

            entity.Property(x => x.AltText)
                .HasMaxLength(500);

            entity.HasIndex(x => new
            {
                x.PostId,
                x.SortOrder
            });

            entity.HasOne(x => x.Post)
                .WithMany(x => x.Images)
                .HasForeignKey(x => x.PostId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }

    private static void ConfigureChats(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<ChatConversation>(entity =>
 {
     entity.ToTable("ChatConversations");
     entity.HasKey(x => x.ConversationId);

     entity.Property(x => x.VisitorTokenHash)
         .HasMaxLength(64)
         .IsRequired();

     entity.Property(x => x.Status)
         .HasMaxLength(20)
         .IsRequired()
         .HasDefaultValue("Bot");

     entity.Property(x => x.ConsultationStage)
         .HasMaxLength(30)
         .IsRequired()
         .HasDefaultValue("New");

     entity.Property(x => x.RecommendationCount)
         .HasDefaultValue(0);

     entity.HasIndex(x => x.VisitorTokenHash);
     entity.HasIndex(x => new { x.Status, x.LastMessageAt });
     entity.HasIndex(x => x.AssignedStaffAccountId);

     entity.HasOne<StaffAccount>()
         .WithMany()
         .HasForeignKey(x => x.AssignedStaffAccountId)
         .OnDelete(DeleteBehavior.Restrict);
 });

        modelBuilder.Entity<ChatMessage>(entity =>
        {
            entity.ToTable("ChatMessages");

            entity.HasKey(x => x.ChatMessageId);

            entity.Property(x => x.SenderType)
                .HasMaxLength(20)
                .IsRequired();

            entity.Property(x => x.Content)
                .HasMaxLength(4000)
                .IsRequired();

            entity.HasIndex(x => new
            {
                x.ConversationId,
                x.SentAt
            });

            entity.HasOne(x => x.Conversation)
                .WithMany(x => x.Messages)
                .HasForeignKey(x => x.ConversationId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne<StaffAccount>()
                .WithMany()
                .HasForeignKey(x => x.StaffAccountId)
                .OnDelete(DeleteBehavior.Restrict);
        });
        modelBuilder.Entity<ChatLead>(entity =>
        {
            entity.ToTable("ChatLeads");

            entity.HasKey(x => x.ChatLeadId);

            entity.Property(x => x.FullName)
                .HasMaxLength(150);

            entity.Property(x => x.PhoneNumber)
                .HasMaxLength(20);

            entity.Property(x => x.ServiceNameSnapshot)
                .HasMaxLength(150);

            entity.Property(x => x.SelectedPackageNameSnapshot)
                .HasMaxLength(150);

            entity.Property(x => x.SelectedPackagePriceSnapshot)
                .HasPrecision(18, 2);

            entity.Property(x => x.UsagePurpose)
                .HasMaxLength(1000);

            entity.Property(x => x.BudgetRange)
                .HasMaxLength(100);

            entity.Property(x => x.InstallationAddress)
                .HasMaxLength(500);

            entity.Property(x => x.PreferredInstallationTime)
                .HasMaxLength(200);

            entity.Property(x => x.Preferences)
                .HasMaxLength(1000);

            entity.Property(x => x.CustomerNote)
                .HasMaxLength(2000);

            entity.Property(x => x.ContactMethod)
                .HasMaxLength(30);

            entity.Property(x => x.LeadStatus)
                .HasMaxLength(30)
                .IsRequired()
                .HasDefaultValue("New");

            entity.Property(x => x.ChatbotSummary)
                .HasMaxLength(2000);

            entity.Property(x => x.Source)
                .HasMaxLength(30)
                .IsRequired()
                .HasDefaultValue("Chatbot");

            entity.HasIndex(x => x.ConversationId)
                .IsUnique();

            entity.HasIndex(x => x.PhoneNumber);

            entity.HasIndex(x => new
            {
                x.LeadStatus,
                x.CreatedAt
            });

            entity.HasOne(x => x.Conversation)
                .WithOne()
                .HasForeignKey<ChatLead>(x => x.ConversationId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
    private static void ConfigureConsultations(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<ConsultationRequest>(entity =>
        {
            entity.ToTable("ConsultationRequests");

            entity.HasKey(x => x.ConsultationRequestId);

            entity.Property(x => x.RequestCode)
                .HasMaxLength(30)
                .IsRequired();

            entity.Property(x => x.FullName)
                .HasMaxLength(150)
                .IsRequired();

            entity.Property(x => x.PhoneNumber)
                .HasMaxLength(20)
                .IsRequired();

            entity.Property(x => x.Status)
                .HasMaxLength(20)
                .IsRequired()
                .HasDefaultValue("New");

            entity.Property(x => x.AdminNote)
                .HasMaxLength(1000);

            entity.HasIndex(x => x.RequestCode)
                .IsUnique();

            entity.HasIndex(x => x.PhoneNumber);

            entity.HasIndex(x => new
            {
                x.Status,
                x.SubmittedAt
            });
        });
    }
    private static void ConfigureSubscriptions(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Subscription>(entity =>
        {
            entity.ToTable("Subscriptions");
            entity.HasKey(x => x.SubscriptionId);

            entity.Property(x => x.PriceSnapshot)
                .HasPrecision(18, 2);

            entity.Property(x => x.Status)
                .HasConversion<string>()
                .HasMaxLength(30);

            entity.HasIndex(x => x.RegistrationRequestId)
                .IsUnique();

            entity.HasIndex(x => x.ExpiresAt);
            entity.HasIndex(x => x.Status);

            entity.HasOne(x => x.RegistrationRequest)
                .WithOne()
                .HasForeignKey<Subscription>(x => x.RegistrationRequestId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.AssignedEmployee)
                .WithMany()
                .HasForeignKey(x => x.AssignedEmployeeId)
                .OnDelete(DeleteBehavior.Restrict);
        });

        modelBuilder.Entity<SubscriptionContactHistory>(entity =>
        {
            entity.ToTable("SubscriptionContactHistories");
            entity.HasKey(x => x.SubscriptionContactHistoryId);

            entity.Property(x => x.ContactedByName)
                .HasMaxLength(150)
                .IsRequired();

            entity.Property(x => x.Result)
                .HasMaxLength(50)
                .IsRequired();

            entity.Property(x => x.Note)
                .HasMaxLength(1000);

            entity.HasIndex(x => x.SubscriptionId);

            entity.HasOne(x => x.Subscription)
                .WithMany(x => x.ContactHistories)
                .HasForeignKey(x => x.SubscriptionId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}


