import { Column, Entity, PrimaryGeneratedColumn } from "typeorm"

@Entity()
export class CheckIn{

 @PrimaryGeneratedColumn()
 id:number

 @Column()
 userId:number

 @Column()
 stationFrom:string

 @Column({nullable:true})
 stationTo:string

 @Column()
 checkInTime:Date

 @Column({nullable:true})
 checkOutTime:Date

 @Column({type:"float",nullable:true})
 fare:number
}
