import {
  IsString,
  IsEmail,
  IsOptional,
  IsArray,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  SocialHandleInputDto,
  ProfileLinkInputDto,
  ProfileAttachmentInputDto,
  ProfileMediaInputDto,
} from '../../auth/dto/auth.dto';

export class UpdateProfileDto {
  @ApiPropertyOptional({ example: 'Hemani' })
  @IsOptional()
  @IsString()
  fullName?: string;

  @ApiPropertyOptional({ example: 'hemani' })
  @IsOptional()
  @IsString()
  username?: string;

  @ApiPropertyOptional({ example: 'hemani@creatorclub.app' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional({ example: '+91 98480 12345' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({ example: 'Luxury Creator & Brand Founder' })
  @IsOptional()
  @IsString()
  headline?: string;

  @ApiPropertyOptional({ example: 'Influencer' })
  @IsOptional()
  @IsString()
  category?: string;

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
    example: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=400&q=80',
  })
  @IsOptional()
  @IsString()
  avatarUrl?: string;

  @ApiPropertyOptional({ example: ['Luxury Lifestyle', 'Brand Collabs', 'Editorial'] })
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

export class ShareProfileDto {
  @ApiPropertyOptional({
    example: 'whatsapp',
    enum: ['whatsapp', 'instagram', 'facebook', 'linkedin', 'x', 'email', 'sms', 'copy_link'],
  })
  @IsOptional()
  @IsString()
  channel?: string;
}
