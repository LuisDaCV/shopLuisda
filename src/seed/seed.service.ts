import { Injectable } from '@nestjs/common';
import { ProductsService } from 'src/products/products.service';
import { initialData } from './data/seed-data';
import { GetUser } from 'src/auth/decorators/get-user.decorator';
import { User } from 'src/auth/entities/user.entity';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt'

@Injectable()
export class SeedService {
  constructor(
    private readonly productService: ProductsService,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>
  ) { }

  async runSeed() {
    await this.deleteTables();
    const adminUser = await this.insertUser();
    await this.insertProducts(adminUser);
    return "SEED EXECUTED";
  }

  private async deleteTables() {
    await this.productService.deleteAllProduct();
    const queryBuilder = this.userRepository.createQueryBuilder();
    await queryBuilder.delete().where({}).execute();

  }
  private async insertUser(): Promise<User> {
    const users: User[] = []

    for (const userData of initialData.users) {
      const { password, ...data } = userData;

      const userdb = this.userRepository.create(
        {
          ...data,
          password: bcrypt.hashSync(password, 10)
        }
      );
      const savedUser = await this.userRepository.save(userdb);
      users.push(savedUser)
    }
    return users[0]
  }

  private async insertProducts(user: User) {
    // await this.productService.deleteAllProduct();  

    // const products = initialData.products;

    // const insertPromises = products.map(product => {
    //   this.productService.create(product);
    // })

    // await Promise.all(insertPromises);
    // return true;
    for (const product of initialData.products) {
      await this.productService.create(product, user);
    }
    return true
  }
}
