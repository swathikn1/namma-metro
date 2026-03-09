import { Entity,PrimaryGeneratedColumn,Column } from "typeorm"

@Entity()
export class Station{

 @PrimaryGeneratedColumn()
 id:number

 @Column()
 name:string

 @Column()
 line:string

 @Column({nullable:true})
 managerEmail:string
}