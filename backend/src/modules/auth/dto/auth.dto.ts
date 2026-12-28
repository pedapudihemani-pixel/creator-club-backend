import {
  IsString,
  IsEmail,
  IsOptional,
  MinLength,
  IsBoolean,
  IsArray,
  ValidateNested,
  IsNumber,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class SocialHandleInputDto {
  @ApiProperty({ example: 'instagram' })
  @IsString()
  platform: string;

  @ApiProperty({ example: '@priya.official' })
  @IsString()
  handle: string;

  @ApiProperty({ example: 'https://instagram.com/priya.official' })
  @IsString()
  url: string;

  @ApiPropertyOptional({ example: 25400 })
  @IsOptional()
  @IsNumber()
  exactCount?: number;
}

export class ProfileLinkInputDto {
  @ApiPropertyOptional({ example: 'lnk_1' })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiProperty({ example: 'Brand Collaborations' })
  @IsString()
  title: string;

  @ApiPropertyOptional({ example: 'Book campaigns & partnerships' })
  @IsOptional()
  @IsString()
  subtitle?: string;

  @ApiProperty({ example: 'https://creatorclub.app/priya/collab' })
  @IsString()
  url: string;
}

export class ProfileAttachmentInputDto {
  @ApiPropertyOptional({ example: 'att_1' })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiProperty({ example: 'Priya_Media_Kit_2026.pdf' })
  @IsString()
  fileName: string;

  @ApiPropertyOptional({ example: 'PDF' })
  @IsOptional()
  @IsString()
  fileType?: string;

  @ApiPropertyOptional({ example: '2.4 MB' })
  @IsOptional()
  @IsString()
  fileSize?: string;

  @ApiProperty({ example: 'https://creatorclub.app/kits/priya.pdf' })
  @IsString()
  fileUrl: string;

  @ApiPropertyOptional({ example: 'Media Deck & Rate Card' })
  @IsOptional()
  @IsString()
  description?: string;
}

export class ProfileMediaInputDto {
  @ApiPropertyOptional({ example: 'med_1' })
  @IsOptional()
  @IsString()
  id?: string;

  @ApiProperty({ example: 'reel', enum: ['photo', 'reel'] })
  @IsString()
  type: 'photo' | 'reel';

  @ApiProperty({ example: 'https://example.com/my-best-work.mp4' })
  @IsString()
  mediaUrl: string;

  @ApiPropertyOptional({ example: 'https://example.com/thumb.jpg' })
  @IsOptional()
  @IsString()
  thumbnailUrl?: string;

  @ApiPropertyOptional({ example: 'Brand Campaign Reel' })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiPropertyOptional({ example: '' })
  @IsOptional()
  @IsString()
  caption?: string;
}

export class RegisterDto {
  @ApiProperty({ example: 'Priya Sharma' })
  @IsString()
  fullName: string;

  @ApiProperty({ example: 'priya' })
  @IsString()
  username: string;

  @ApiProperty({ example: 'priya@creatorclub.app' })
  @IsEmail()
  email: string;

  @ApiPropertyOptional({ example: '+91 98480 55443' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiProperty({ example: 'password123', minLength: 6 })
  @IsString()
  @MinLength(6)
  password: string;

  @ApiPropertyOptional({ example: 'Influencer' })
  @IsOptional()
  @IsString()
  category?: string;

  @ApiPropertyOptional({ example: 'Luxury Creator & Editorial Host' })
  @IsOptional()
  @IsString()
  headline?: string;

  @ApiPropertyOptional({ example: 'Hyderabad, India' })
  @IsOptional()
  @IsString()
  location?: string;

  @ApiPropertyOptional({
    example: 'Curating modern luxury, digital storytelling, and brand partnerships.',
  })
  @IsOptional()
  @IsString()
  bio?: string;

  @ApiPropertyOptional({
    example: 'https://images.unsplash.com/photo-1531746020798-e6953c6e8e04?w=400&q=80',
  })
  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @ApiPropertyOptional({ example: ['Luxury Lifestyle', 'Brand Collabs'] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({ type: [SocialHandleInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => SocialHandleInputDto)
  socialHandles?: SocialHandleInputDto[];

  @ApiPropertyOptional({ type: [ProfileLinkInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProfileLinkInputDto)
  links?: ProfileLinkInputDto[];

  @ApiPropertyOptional({ type: [ProfileAttachmentInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProfileAttachmentInputDto)
  attachments?: ProfileAttachmentInputDto[];

  @ApiPropertyOptional({ type: [ProfileMediaInputDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ProfileMediaInputDto)
  mediaItems?: ProfileMediaInputDto[];
}

export class LoginDto {
  @ApiProperty({
    example: 'hemani',
    description: 'Username, email, or phone number',
  })
  @IsString()
  identifier: string;

  @ApiProperty({ example: 'password123' })
  @IsString()
  password: string;

  @ApiPropertyOptional({ example: true })
  @IsOptional()
  @IsBoolean()
  rememberMe?: boolean;
}

export class ForgotPasswordDto {
  @ApiProperty({ example: 'hemani@creatorclub.app' })
  @IsString()
  identifier: string;
}

export class ResetPasswordDto {
  @ApiProperty({ example: '123456' })
  @IsString()
  token: string;

  @ApiProperty({ example: 'newStrongPassword1!', minLength: 6 })
  @IsString()
  @MinLength(6)
  newPassword: string;
}

export class ChangePasswordDto {
  @ApiProperty({ example: 'password123' })
  @IsString()
  currentPassword: string;

  @ApiProperty({ example: 'newStrongPassword1!', minLength: 6 })
  @IsString()
  @MinLength(6)
  newPassword: string;
}

export class RefreshTokenDto {
  @ApiProperty({ example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...' })
  @IsString()
  refreshToken: string;
}
