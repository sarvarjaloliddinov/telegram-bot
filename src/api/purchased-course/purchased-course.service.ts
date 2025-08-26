import { Injectable, NotFoundException, HttpStatus, Inject } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PurchasedCourseEntity } from 'src/core/purchased-course.entity';
import { CreatePurchasedCourseDto } from './dto/create-purchased-course.dto';
import { FileService } from 'src/infrastructure/file';
import { TelegramFileService } from 'src/infrastructure/telegram_file';
import { PaymentStatus } from 'src/common/database/Enum';
import { BotService } from 'src/bot/bot.service';
import { Telegraf } from 'telegraf';

@Injectable()
export class PurchasedCourseService {
  constructor(
    @InjectRepository(PurchasedCourseEntity)
    private readonly purchasedRepo: Repository<PurchasedCourseEntity>,
    private readonly fileService: FileService,
    private readonly telegramFileService: TelegramFileService,
    private readonly botService: BotService,
  ) { }

  // async create(dto: CreatePurchasedCourseDto, file?: Express.Multer.File) {
  //   let checkImageFileName = '';

  //   if (file) {
  //     checkImageFileName = await this.fileService.saveFile(file);
  //   }

  //   const newPurchase = this.purchasedRepo.create({
  //     ...dto,
  //     status: dto.status ?? 'pending',
  //     checkImage: checkImageFileName,
  //     user: { id: dto.userId },
  //     course: { id: dto.courseId },
  //   });

  //   const saved = await this.purchasedRepo.save(newPurchase);

  //   return {
  //     message: 'Course purchased successfully. Awaiting verification.',
  //     status: HttpStatus.CREATED,
  //     data: saved,
  //   };
  // }

  async create(dto: CreatePurchasedCourseDto & { fileId?: string }, file?: Express.Multer.File) {
    let checkImageFileName = '';

    if (file) {
      checkImageFileName = await this.fileService.saveFile(file);
    } else if (dto.fileId) {
      checkImageFileName = await this.telegramFileService.downloadTelegramFile(dto.fileId);
    }

    const newPurchase = this.purchasedRepo.create({
      ...dto,
      checkImage: checkImageFileName,
      user: { id: dto.userId },
      course: { id: dto.courseId },
    });

    const saved = await this.purchasedRepo.save(newPurchase);

    return {
      message: 'Course purchased successfully',
      status: HttpStatus.CREATED,
      data: saved,
    };
  }




  async findAll() {
    const list = await this.purchasedRepo.find({
      relations: ['user', 'course'],
    });
    return {
      message: 'All purchased courses retrieved',
      status: HttpStatus.OK,
      data: list,
    };
  }

  async findWithStatus(status: PaymentStatus) {
    const list = await this.purchasedRepo.find({
      where: { status },
      relations: ['user', 'course'],
    });
    return {
      message: 'All pending payments',
      status: HttpStatus.OK,
      data: list,
    };
  }

  async findOne(id: string) {
    const item = await this.purchasedRepo.findOne({
      where: { id },
      relations: ['user', 'course'],
    });

    if (!item) throw new NotFoundException('Purchased course not found');

    return {
      message: 'Purchased course found',
      status: HttpStatus.OK,
      data: item,
    };
  }

  async remove(id: string) {
    const item = await this.findOne(id);
    await this.purchasedRepo.remove(item.data);
    return {
      message: 'Purchased course deleted successfully',
      status: HttpStatus.OK,
      data: null,
    };
  }

  async findAllByCourseId(courseId: string) {
    const purchases = await this.purchasedRepo.find({
      where: { course: { id: courseId } },
      relations: ['user', 'course'],
    });

    return {
      message: 'Purchased users for the course retrieved successfully.',
      status: HttpStatus.OK,
      data: purchases,
    };
  }

  async updateStatus(id: string, status: PaymentStatus) {
    // const item = await this.purchasedRepo.findOne({
    //   where: { id },
    //   relations: ['user', 'course'],
    // });

    // if (!item) {
    //   throw new NotFoundException('Purchased course not found');
    // }

    // item.status = status;
    // const updated = await this.purchasedRepo.save(item);

    // // ✅ Telegram orqali foydalanuvchiga habar yuborish:
    // try {
    //   const telegramId = item.user.telegramId;
    //   if (telegramId) {
    //     const bot = this.botService.getBot(); // BotService dan olinadi

    //     const message =
    //       status === PaymentStatus.VERIFIED
    //         ? '✅ To‘lovingiz tasdiqlandi! Kursga kirish huquqi berildi.'
    //         : status === PaymentStatus.UNVERFIIED
    //           ? '❌ To‘lovingiz rad etildi. Iltimos, qaytadan urinib ko‘ring.'
    //           : `ℹ️ To‘lov statusi: ${status}`;

    //     await bot.telegram.sendMessage(telegramId, message);
    //   }
    // } catch (err) {
    //   console.error('Telegramga habar yuborishda xatolik:', err);
    // }

    // return {
    //   message: 'Purchased course status updated successfully',
    //   status: HttpStatus.OK,
    //   data: updated,
    // };
  }
}
