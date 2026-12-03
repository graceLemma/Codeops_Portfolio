import { Body, Controller, Post } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiResponse, ApiSecurity, ApiTags } from '@nestjs/swagger';
import { ApiCommonFailureResponses } from '../common/api-docs.decorators.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './login.dto.js';
import { Public } from './public.decorator.js';

@Controller('auth')
@ApiTags('auth')
@ApiSecurity('api-key')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @Public()
  @ApiOperation({ summary: 'Issue a bearer token for a seeded user' })
  @ApiBody({ type: LoginDto })
  @ApiResponse({ status: 201, description: 'The access token and user.' })
  @ApiCommonFailureResponses()
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto.email, dto.password);
  }
}
