import { Controller, Get } from '@nestjs/common';
import { ReportesService } from './reportes.service';

@Controller('reportes')
export class ReportesController {
  constructor(private service: ReportesService) {}

  @Get('dashboard')
  getDashboard() {
    return this.service.getDashboard();
  }
}
